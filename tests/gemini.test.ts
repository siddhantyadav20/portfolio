import { afterEach, describe, expect, it, vi } from "vitest";
import { firstToFinish, GeminiError, pieceOf, readSse, streamGemini, type GeminiModel } from "@/lib/gemini";

describe("readSse", () => {
  it("reads complete events and holds back the one still arriving", () => {
    const { events, rest } = readSse('data: {"a":1}\n\ndata: {"b":2}\n\ndata: {"c"');
    expect(events).toEqual(['{"a":1}', '{"b":2}']);
    expect(rest).toBe('data: {"c"');
  });

  it("copes with CRLF line endings", () => {
    expect(readSse('data: {"a":1}\r\n\r\n').events).toEqual(['{"a":1}']);
  });

  it("gives the same events however the network split them", () => {
    const whole = 'data: {"t":"Hel"}\n\ndata: {"t":"lo"}\n\n';
    let buffer = "";
    const seen: string[] = [];
    for (const ch of whole) {
      buffer += ch;
      const { events, rest } = readSse(buffer);
      seen.push(...events);
      buffer = rest;
    }
    expect(seen).toEqual(['{"t":"Hel"}', '{"t":"lo"}']);
  });
});

describe("pieceOf", () => {
  it("takes the answer's text from text deltas", () => {
    expect(pieceOf({ event_type: "step.delta", delta: { type: "text", text: "Yes, I have." } })).toEqual({
      text: "Yes, I have.",
    });
  });

  it("skips thinking and every other kind of delta", () => {
    expect(pieceOf({ event_type: "step.delta", delta: { type: "thought", text: "hmm" } })).toBeNull();
    expect(pieceOf({ event_type: "step.start" })).toBeNull();
    expect(pieceOf({ event_type: "interaction.created" })).toBeNull();
  });

  it("marks the end of the stream", () => {
    expect(pieceOf({ event_type: "interaction.completed" })).toEqual({ done: true });
  });

  it("throws on an error event, so the route says it failed", () => {
    expect(() => pieceOf({ event_type: "error", error: { code: 429, message: "quota" } })).toThrow(/429 quota/);
  });
});

describe("streamGemini", () => {
  const model: GeminiModel = { id: "test", thinking: "minimal" };
  const say = (text: string) => `data: ${JSON.stringify({ event_type: "step.delta", delta: { type: "text", text } })}\n\n`;
  const DONE = 'data: {"event_type":"interaction.completed"}\n\n';

  /** Answers with these events, then closes, or then hangs until aborted. */
  function google(events: string[], then: "close" | "hang") {
    vi.stubGlobal("fetch", (_: string, init: RequestInit) => {
      const body = new ReadableStream<Uint8Array>({
        start(c) {
          for (const e of events) c.enqueue(new TextEncoder().encode(e));
          if (then === "close") c.close();
          else init.signal!.addEventListener("abort", () => c.error(init.signal!.reason));
        },
      });
      return Promise.resolve(new Response(body));
    });
  }
  async function ask(signal = new AbortController().signal) {
    const pieces = [];
    for await (const piece of streamGemini(model, "", "?", signal, 40)) pieces.push(piece);
    return pieces;
  }
  afterEach(() => vi.unstubAllGlobals());

  it("gives the answer and stops when Google says it is done", async () => {
    google([say("Yes, "), say("I have."), DONE], "hang");
    expect(await ask()).toEqual([{ text: "Yes, " }, { text: "I have." }]);
  });

  it("gives up on a model that opens the stream and says nothing", async () => {
    google(['data: {"event_type":"interaction.created"}\n\n'], "hang");
    await expect(ask()).rejects.toMatchObject({ code: "silent" });
  });

  it("gives up on one that goes quiet half way", async () => {
    google([say("I")], "hang");
    await expect(ask()).rejects.toMatchObject({ code: "silent" });
  });

  it("does not pass off half an answer as a whole one", async () => {
    google([say("I")], "close");
    await expect(ask()).rejects.toMatchObject({ code: "cut_short" });
  });

  it("carries the status of a refusal", async () => {
    vi.stubGlobal("fetch", () => Promise.resolve(new Response("quota", { status: 429 })));
    await expect(ask()).rejects.toMatchObject({ code: "429" });
  });
});

describe("firstToFinish", () => {
  const models: GeminiModel[] = ["a", "b", "c"].map((id) => ({ id, thinking: "minimal" }));
  type Turn = { after: number; fails?: string };

  async function race(turns: Record<string, Turn>, signal = new AbortController().signal) {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const asked: string[] = [];
    const dropped: string[] = [];
    const answer = await firstToFinish(
      models,
      async function* (model, stop) {
        asked.push(model.id);
        const { after, fails } = turns[model.id];
        yield { text: model.id };
        await new Promise((resolve, reject) => {
          setTimeout(resolve, after);
          stop.addEventListener("abort", () => {
            dropped.push(model.id);
            reject(stop.reason);
          });
        });
        if (fails) throw new GeminiError(fails, fails);
        yield { text: "." };
      },
      signal,
      30,
    );
    return { asked, answer, dropped };
  }
  afterEach(() => vi.restoreAllMocks());

  it("asks one model when that one answers", async () => {
    const { asked, answer } = await race({ a: { after: 5 }, b: { after: 5 }, c: { after: 5 } });
    expect({ asked, answer }).toEqual({ asked: ["a"], answer: { text: "a." } });
  });

  it("goes with the next when the first stalls part way, and drops the first", async () => {
    const { asked, answer, dropped } = await race({ a: { after: 300 }, b: { after: 5 }, c: { after: 5 } });
    expect({ asked, answer }).toEqual({ asked: ["a", "b"], answer: { text: "b." } });
    expect(dropped).toContain("a");
  });

  it("does not wait out the head start of one that has failed, or show what it had written", async () => {
    const from = performance.now();
    const { answer } = await race({ a: { after: 0, fails: "503" }, b: { after: 0, fails: "429" }, c: { after: 0 } });
    expect(answer).toEqual({ text: "c." });
    expect(performance.now() - from).toBeLessThan(30);
  });

  it("fails only when they all have, and says how each did", async () => {
    await expect(
      race({ a: { after: 90, fails: "silent" }, b: { after: 5, fails: "503" }, c: { after: 5, fails: "429" } }),
    ).rejects.toMatchObject({ code: "silent,503,429" });
  });

  it("stops when it is told to", async () => {
    const stop = new AbortController();
    setTimeout(() => stop.abort(new GeminiError("late", "")), 45);
    await expect(
      race({ a: { after: 900 }, b: { after: 900 }, c: { after: 900 } }, stop.signal),
    ).rejects.toMatchObject({ code: expect.stringContaining("late") });
  });
});
