const piece = (kind, length, axis, row, col, goal) => ({ id: kind, kind, length, axis, row, col, goal });

export const EXAMPLES = [
  {
    title: 'Misto',
    levels: [
      { best: 4, goal: 'Fai uscire l’ambulanza e porta la bici alla rastrelliera.', pieces: [piece('ambulance', 2, 'v', 3, 2), piece('bike', 1, 'v', 3, 0, [3, 3]), piece('tub', 2, 'h', 0, 1), piece('taxi', 2, 'h', 2, 1)] },
      { best: 7, goal: 'Ambulanza fuori, bici alla rastrelliera, autobus alla fermata.', pieces: [piece('ambulance', 2, 'v', 3, 2), piece('bus', 3, 'v', 0, 1, [2, 1]), piece('bike', 1, 'v', 2, 2, [2, 0]), piece('tub', 2, 'v', 2, 4), piece('hotdog', 3, 'v', 2, 3), piece('taxi', 2, 'h', 3, 0)] },
      { best: 9, goal: 'Ambulanza fuori, bici alla rastrelliera, autobus alla fermata, mucca sul prato.', pieces: [piece('ambulance', 2, 'v', 3, 2), piece('bus', 3, 'v', 2, 4, [0, 4]), piece('bike', 1, 'v', 2, 3, [3, 1]), piece('cow', 1, 'v', 1, 3, [2, 3]), piece('tub', 2, 'h', 0, 3), piece('hotdog', 3, 'v', 2, 1), piece('teacher', 2, 'h', 1, 1)] },
      { best: 11, goal: 'Ambulanza fuori, pompieri agli idranti, gelati agli ombrelloni, monopattino al suo posto.', pieces: [piece('ambulance', 2, 'v', 3, 2), piece('fire', 3, 'v', 1, 0, [0, 0]), piece('gelato', 2, 'h', 3, 3, [3, 1]), piece('scooter', 1, 'v', 2, 1, [0, 4]), piece('penguin', 1, 'v', 0, 2), piece('sofa', 2, 'h', 4, 0), piece('dino', 2, 'h', 1, 1), piece('banana', 3, 'v', 0, 3)] },
    ],
  },
];
