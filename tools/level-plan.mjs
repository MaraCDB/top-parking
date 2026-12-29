const PLAIN_SHORT = ['car', 'taxi', 'tub'];
const PLAIN = [...PLAIN_SHORT, 'hotdog', 'sofa', 'teacher', 'dino', 'banana', 'carGreen'];

/**
 * How each found level was asked for, by id. `goals` are the vehicles with a place, `news` the plain ones that must be there and
 * `others` the ones that may; every pair is [least, most]. `leaving` is the fewest moves before a vehicle can leave,
 * `farGoals` refuses a small vehicle that starts beside its place.
 */
export const SEARCHES = {
  p031: { size: 5, exits: 1, goals: ['bike'], news: [], others: PLAIN_SHORT, vehicles: [4, 5], free: [15, 18], moves: [4, 4], bits: [7.4, 9], leaving: 2, seed: 31, tries: 1500 },
  p032: { size: 5, exits: 1, goals: ['bike'], news: ['hotdog'], others: PLAIN_SHORT, vehicles: [5, 5], free: [15, 15], moves: [5, 5], bits: [9.4, 10.4], leaving: 3, farGoals: true, seed: 5, tries: 1500 },
  p033: { size: 5, exits: 1, goals: ['cow'], news: ['sofa'], others: [...PLAIN_SHORT, 'hotdog'], vehicles: [5, 6], free: [14, 14], moves: [6, 6], bits: [13.4, 14.2], leaving: 3, seed: 33, tries: 1000 },
  p034: { size: 5, exits: 1, goals: ['cart'], news: [], others: [...PLAIN_SHORT, 'hotdog', 'sofa'], vehicles: [6, 6], free: [14, 14], moves: [6, 6], bits: [15, 15.8], leaving: 4, seed: 34, tries: 1000 },
  p035: { size: 5, exits: 1, goals: ['scooter', 'bike'], news: ['teacher'], others: [...PLAIN_SHORT, 'hotdog', 'sofa'], vehicles: [6, 7], free: [12, 13], moves: [7, 7], bits: [18.2, 19], leaving: 4, seed: 35, tries: 1500 },
  p036: { size: 5, exits: 1, goals: ['fire', 'cow'], news: ['dino'], others: [...PLAIN_SHORT, 'hotdog', 'sofa', 'teacher'], vehicles: [7, 7], free: [10, 11], moves: [8, 8], bits: [22.4, 23.2], leaving: 4, seed: 36, tries: 68 },
  p037: { size: 5, exits: 1, goals: ['fire', 'bike'], news: ['banana'], others: [...PLAIN_SHORT, 'hotdog', 'sofa', 'teacher', 'dino'], vehicles: [7, 8], free: [9, 9], moves: [9, 10], bits: [29.1, 29.9], leaving: 5, seed: 37, tries: 359 },
  p039: { size: 6, exits: 1, goals: ['bus', 'gelato', 'bike'], news: [], others: PLAIN, vehicles: [12, 13], free: [6, 9], moves: [16, 16], bits: [43, 44.4], leaving: 5, seed: 39, tries: 145 },
  p040: { size: 6, exits: 1, goals: ['fire', 'cow', 'gelato'], news: [], others: PLAIN, vehicles: [12, 13], free: [6, 9], moves: [18, 18], bits: [46.4, 47.4], leaving: 5, seed: 40, tries: 91 },
  p041: { size: 6, exits: 1, goals: ['bus', 'fire', 'scooter'], news: [], others: PLAIN, vehicles: [12, 13], free: [6, 9], moves: [18, 19], bits: [49, 52], leaving: 5, seed: 41, tries: 460 },
  p043: { size: 6, exits: 1, goals: ['bus', 'gelato', 'cow'], news: [], others: PLAIN, vehicles: [12, 13], free: [6, 9], moves: [19, 19], bits: [55, 57.5], leaving: 5, seed: 43, tries: 29 },
  p044: { size: 6, exits: 1, goals: ['fire', 'gelato', 'scooter'], news: [], others: PLAIN, vehicles: [12, 13], free: [6, 9], moves: [20, 20], bits: [58.5, 59.9], leaving: 5, seed: 44, tries: 97 },
  p045: { size: 6, exits: 1, goals: ['bus', 'bike', 'cart', 'gelato'], news: [], others: PLAIN, vehicles: [12, 13], free: [6, 9], moves: [20, 20], bits: [60.3, 61.5], leaving: 5, seed: 45, tries: 61 },
  p046: { size: 6, exits: 1, goals: ['bus', 'fire', 'bike'], news: [], others: PLAIN, vehicles: [12, 13], free: [6, 9], moves: [20, 20], bits: [62.5, 65.5], leaving: 5, seed: 46, tries: 1116 },
  p048: { size: 6, exits: 2, goals: ['bus', 'cart'], news: [], others: PLAIN, vehicles: [12, 13], free: [6, 9], moves: [21, 23], bits: [69, 73.5], leaving: 5, seed: 48, tries: 71 },
  p049: { size: 6, exits: 2, goals: ['gelato', 'bike', 'cow'], news: [], others: PLAIN, vehicles: [12, 13], free: [6, 9], moves: [23, 24], bits: [74.5, 78], leaving: 5, seed: 49, tries: 474 },
  p050: { size: 6, exits: 2, goals: ['bus', 'scooter'], news: [], others: PLAIN, vehicles: [12, 13], free: [6, 9], moves: [24, 26], bits: [79, 82.5], leaving: 5, seed: 50, tries: 463 },
  p051: { size: 6, exits: 2, goals: ['gelato', 'cart', 'bike'], news: [], others: PLAIN, vehicles: [12, 13], free: [6, 9], moves: [26, 28], bits: [83.5, 87.5], leaving: 5, seed: 51, tries: 79 },
};
