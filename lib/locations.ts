export const STATES = [
  "Kaduna", "Abuja (FCT)", "Lagos", "Kano", "Katsina", "Sokoto", "Kebbi", "Zamfara",
  "Jigawa", "Bauchi", "Gombe", "Yobe", "Borno", "Adamawa", "Taraba", "Plateau",
  "Nasarawa", "Benue", "Kogi", "Kwara", "Niger",
];

export const AREAS_BY_STATE: Record<string, string[]> = {
  Kaduna: ["Barnawa", "Kakuri", "Ungwan Rimi", "Malali", "Sabon Tasha", "Television", "Narayi", "Kawo", "Rigasa", "Ungwan Sarki"],
  "Abuja (FCT)": ["Wuse", "Garki", "Maitama", "Asokoro", "Gwarinpa", "Kubwa", "Lugbe", "Jabi", "Lokogoma"],
  Lagos: ["Lekki", "Ajah", "Ikeja", "Yaba", "Surulere", "Victoria Island", "Ikoyi", "Magodo", "Ikorodu"],
};
