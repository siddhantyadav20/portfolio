/* A slice of Suturo's own data, so the card is the real thing and not a mock-up.

   MCC's "Final Result of Round 1 for PG Counselling 2025": MD and MS seats, All
   India quota, open category. What was allotted and to which All India Ranks,
   as printed. Suturo states facts about past rounds and never chances, and so
   does this: do not turn it into advice. Taken from its snapshot
   52c916ab.0c201d8b51b8. */

export const SOURCE = "https://cdnbbsr.s3waas.gov.in/s3e0f7a4d0ef9b84b83b693bbf3feb8e6e/uploads/2025/11/202511221303622410.pdf";

export type Seat = readonly [first: number, last: number, seats: number, course: string, college: string];

/** Forty-nine of the 2,127, spread evenly along the ranks. */
export const SEATS: readonly Seat[] = [
  [9, 291, 7, "MD General Medicine", "Madras Medical College, Chennai"],
  [13, 641, 2, "MD General Medicine", "Government Medical College, Patiala"],
  [16, 16, 1, "MD General Medicine", "Nizams Institute of Medical Sciences, Hyderabad"],
  [19, 170, 5, "MD General Medicine", "B J Medical College, Ahmedabad"],
  [22, 2395, 6, "MS General Surgery", "Osmania Medical College, Hyderabad"],
  [34, 62, 5, "MD General Medicine", "Maulana Azad Medical College, New Delhi"],
  [36, 529, 6, "MD Paediatrics", "Lady Hardinge Medical College, New Delhi"],
  [44, 125, 4, "MD General Medicine", "Seth GS Medical College, Mumbai"],
  [69, 538, 7, "MD General Medicine", "Government Medical College, Nagpur"],
  [76, 385, 6, "MD General Medicine", "Osmania Medical College, Hyderabad"],
  [95, 564, 8, "MS General Surgery", "Grant Medical College, Mumbai"],
  [110, 123, 2, "MS General Surgery", "Maulana Azad Medical College, New Delhi"],
  [134, 439, 11, "MD General Medicine", "SMS Medical College, Jaipur"],
  [173, 2436, 5, "MS General Surgery", "Gandhi Medical College, Secunderabad"],
  [199, 1751, 6, "MD Paediatrics", "Seth GS Medical College, Mumbai"],
  [234, 386, 3, "MD Nuclear Medicine", "Tata Memorial Centre, Mumbai"],
  [278, 1162, 3, "MD General Medicine", "Goa Medical College, Panaji"],
  [313, 2540, 4, "MS General Surgery", "Medical College, Thiruvananthapuram"],
  [406, 1269, 3, "MD General Medicine", "Regional Institute of Medical Sciences, Imphal"],
  [465, 1311, 2, "MS Orthopaedics", "B J Medical College, Ahmedabad"],
  [587, 658, 3, "MD Nuclear Medicine", "Bhabha Atomic Research Centre, Mumbai"],
  [729, 2618, 2, "MD Psychiatry", "B J Medical College, Ahmedabad"],
  [810, 1167, 3, "MS Orthopaedics", "Seth GS Medical College, Mumbai"],
  [1020, 1723, 2, "MD Psychiatry", "Topiwala National Medical College, Mumbai"],
  [1265, 1515, 2, "MS Otorhinolaryngology/ENT", "Maulana Azad Medical College, New Delhi"],
  [1443, 2337, 2, "MS Ophthalmology", "Seth GS Medical College, Mumbai"],
  [1775, 2442, 3, "MS Orthopaedics", "Government Medical College, Chandigarh"],
  [2139, 2205, 3, "MD Paediatrics", "Stanley Medical College, Chennai"],
  [2526, 2951, 3, "MS Orthopaedics", "Medical College, Baroda"],
  [3030, 3030, 1, "MD Emergency Medicine", "SMS Medical College, Jaipur"],
  [3717, 3717, 1, "MD Paediatrics", "Hassan Institute of Medical Sciences, Hassan"],
  [4453, 4750, 2, "MS Ophthalmology", "Grant Medical College, Mumbai"],
  [5300, 5300, 1, "MD Emergency Medicine", "Grant Medical College, Mumbai"],
  [6393, 7142, 4, "MD Anaesthesiology", "Lady Hardinge Medical College, New Delhi"],
  [7735, 8633, 2, "MD Pathology", "Maulana Azad Medical College, New Delhi"],
  [9297, 9413, 2, "MS Otorhinolaryngology/ENT", "Indira Gandhi Medical College, Shimla"],
  [11258, 21080, 2, "MD Pharmacology", "B. J. Govt. Medical College, Pune"],
  [13476, 20576, 6, "MD Pathology", "SMS Medical College, Jaipur"],
  [16169, 16169, 1, "MD Hospital Administration", "Rangaraya Medical College, Kakinada"],
  [19883, 19883, 1, "MD Microbiology", "Seth GS Medical College, Mumbai"],
  [23137, 25314, 4, "MD Pathology", "MP Shah Medical College, Jamnagar"],
  [28562, 28562, 1, "MD Microbiology", "Government Medical College, Jammu"],
  [34044, 34044, 1, "MD BioChemistry", "Tirunelveli Medical College, Tirunelveli"],
  [41019, 41019, 1, "MD Pharmacology", "Andhra Medical College, Visakhapatnam"],
  [49164, 49164, 1, "MD BioChemistry", "VP Chest Institute of Medical Sciences, Delhi"],
  [58740, 58740, 1, "MD Physiology", "Moti Lal Nehru Medical College, Allahabad"],
  [70857, 70857, 1, "MD BioChemistry", "Silchar Medical College, Silchar"],
  [84973, 84973, 1, "MD Physiology", "Jhalawar Medical College, Jhalawar"],
  [105948, 105948, 1, "MD Physiology", "Shri Krishna Medical College, Muzzafarpur"],
];

/** All 2,127, by the first rank allotted, in equal steps of the axis below. */
export const SPREAD: readonly number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 1, 2, 3, 1, 4, 4, 2, 3, 3, 2, 3, 4, 8, 6, 2, 10, 4, 13, 14, 8, 12, 18, 26, 26, 26, 23, 30, 29, 29, 39, 45, 52, 48, 47, 65, 60, 79, 99, 94, 103, 105, 97, 97, 94, 39, 49, 56, 92, 80, 103, 109, 73, 47, 26, 7];

/** The axis is logarithmic, from 1 to this. */
export const LAST = 110000;
