const engineReviews = [
  {
    "flag": "Anti-Marshall L2 · 10.Bxf7+ · 1.35 pawn swing · Compare Nxd4 exd4 Qxd4 Bb7",
    "before": "r1bq1rk1/2ppbppp/p4n2/4p3/Pp1nP3/1B3N2/1PP2PPP/RNBQR1K1 w - - 0 10",
    "after": "r1bq1rk1/2ppbBpp/p4n2/4p3/Pp1nP3/5N2/1PP2PPP/RNBQR1K1 b - - 0 10",
    "baseline": [
      68,
      -67
    ],
    "page": 18,
    "kind": "Book tactic",
    "note": "The book gives 10…Rxf7 11.Nxe5. Now the knight forks the rook on f7 and the knight on d4. What if the king takes instead? Stockfish gives 10…Kxf7 11.Nxe5+ Kg8 12.Qxd4. White recovers the knight with the black king exposed.",
    "best": [
      60,
      [
        "Nxd4",
        "exd4",
        "e5",
        "Ne8",
        "Qxd4",
        "Bb7",
        "Rd1",
        "d6"
      ]
    ],
    "reply": [
      83,
      [
        "Kxf7",
        "Nxe5+",
        "Kg8",
        "Qxd4",
        "Bb7",
        "Nd2",
        "d5",
        "exd5"
      ]
    ]
  },
  {
    "flag": "Bird Variation L4 · 6…Nf6 · 0.82 pawn swing · Compare d6 d3 Nf6 Nd2",
    "before": "r1bqk1nr/pppp1ppp/8/2b5/2BpP3/8/PPPP1PPP/RNBQ1RK1 b kq - 3 6",
    "after": "r1bqk2r/pppp1ppp/5n2/2b5/2BpP3/8/PPPP1PPP/RNBQ1RK1 w kq - 4 7",
    "baseline": [
      64,
      146
    ],
    "page": 228,
    "kind": "Opening trap",
    "note": "Black wants to develop with tempo against e4. Play 7.e5! The knight has to move or Black must counter in the center. Caruana also examines 6…d6, which gives the c5-bishop pawn support before developing the knight.",
    "best": [
      50,
      [
        "d6",
        "d3",
        "Nf6",
        "a4",
        "O-O",
        "Bg5",
        "h6",
        "Bh4"
      ]
    ],
    "reply": [
      188,
      [
        "e5",
        "Ne4",
        "d3",
        "d5",
        "Bb3",
        "Ng5",
        "f4",
        "Ne6"
      ]
    ]
  },
  {
    "flag": "Schliemann Defence L6 · 7…Be7 · 1.13 pawn swing · Compare Bg4 h3 Bh5 Qd3",
    "before": "r1bqkb1r/ppp3pp/2np1n2/4p3/2B1P3/5N2/PPP2PPP/RNBQ1RK1 b kq - 1 7",
    "after": "r1bqk2r/ppp1b1pp/2np1n2/4p3/2B1P3/5N2/PPP2PPP/RNBQ1RK1 w kq - 2 8",
    "baseline": [
      57,
      170
    ],
    "page": 236,
    "kind": "Opening trap",
    "note": "Black wants to castle, but the f-pawn is gone. Play 8.Ng5 and look at f7. The book shows 8…Rf8 9.Nxh7 Nxh7 10.Qh5+, winning a pawn. Stockfish prefers 7…Bg4, pinning the f3-knight to the queen.",
    "best": [
      57,
      [
        "Bg4",
        "h3",
        "Bh5",
        "Qd3",
        "Qd7",
        "a3",
        "O-O-O",
        "Nc3"
      ]
    ],
    "reply": [
      179,
      [
        "Ng5",
        "Na5",
        "Bf7+",
        "Kf8",
        "a4",
        "h6",
        "Ne6+",
        "Bxe6"
      ]
    ]
  },
  {
    "flag": "Caruana – Giri · 14.h3 · 0.86 pawn swing · Compare Rd2 f5 Bg5 h6",
    "before": "r4rk1/2pqbppp/p1n1b3/1p1pP3/8/1PN1BN2/PP2QPPP/R2R2K1 w - - 5 14",
    "after": "r4rk1/2pqbppp/p1n1b3/1p1pP3/8/1PN1BN1P/PP2QPP1/R2R2K1 b - - 0 14",
    "baseline": [
      23,
      -63
    ],
    "page": 128,
    "kind": "Game move and book correction",
    "note": "Caruana played 14.h3, but recommends 14.Rd2 to double rooks against d5. Why hurry? After 14.h3 f6! 15.exf6 Rxf6 the rook pressures f3 and the pawn on h3 can become a target.",
    "best": [
      20,
      [
        "Rd2",
        "Nd8",
        "Bg5",
        "Bxg5",
        "Nxg5",
        "c6",
        "Qe3",
        "h6"
      ]
    ],
    "reply": [
      -23,
      [
        "f6",
        "exf6",
        "Rxf6",
        "Ng5",
        "Rf5",
        "Nxe6",
        "Qxe6",
        "Bf4"
      ]
    ]
  },
  {
    "flag": "Caruana – Giri · 14…Rad8 · 0.80 pawn swing · Compare f6 Nd4 Nxd4 Bxd4",
    "before": "r4rk1/2pqbppp/p1n1b3/1p1pP3/8/1PN1BN1P/PP2QPP1/R2R2K1 b - - 0 14",
    "after": "3r1rk1/2pqbppp/p1n1b3/1p1pP3/8/1PN1BN1P/PP2QPP1/R2R2K1 w - - 1 15",
    "baseline": [
      -63,
      17
    ],
    "page": 128,
    "kind": "Missed opportunity",
    "note": "Giri brings a rook to the d-file. Caruana points out that 14…f6! was stronger immediately. Now 15.Rd2 lets White prepare to double rooks, so the same pawn break comes a move late.",
    "best": [
      -23,
      [
        "f6",
        "exf6",
        "Rxf6",
        "Ng5",
        "Rf5",
        "Nxe6",
        "Qxe6",
        "Bf4"
      ]
    ],
    "reply": [
      35,
      [
        "Rd2",
        "f5",
        "Bf4",
        "d4",
        "Rad1",
        "Qe8",
        "Nxd4",
        "Nxd4"
      ]
    ]
  },
  {
    "flag": "Caruana – Giri · 36.g5 · 0.82 pawn swing · Compare Bb6 R8d6 Qc8+ Kh7",
    "before": "3r3k/6p1/8/3r4/2Q3PP/4B2K/1b3P2/8 w - - 1 36",
    "after": "3r3k/6p1/8/3r2P1/2Q4P/4B2K/1b3P2/8 b - - 0 36",
    "baseline": [
      250,
      168
    ],
    "page": 132,
    "kind": "Game move",
    "note": "The pawn heads for g6, where it can support a queen check on h7. After 36…Bd4 37.Bxd4 Rxd4, White can enter on f7. Stockfish prefers 36.Qe2 first, defending the bishop on e3 and keeping g5 in reserve.",
    "best": [
      259,
      [
        "Qe2",
        "Be5",
        "g5",
        "Bd4",
        "Bf4",
        "Rf8",
        "Bg3",
        "Rdf5"
      ]
    ],
    "reply": [
      186,
      [
        "Bd4",
        "Bxd4",
        "Rxd4",
        "Qf7",
        "R4d5",
        "f3",
        "Kh7",
        "Kg4"
      ]
    ]
  },
  {
    "flag": "Caruana – Giri · 38…R8d7 · 1.36 pawn swing · Compare Rd3+ Kh2 R3d5 Kg3",
    "before": "3r3k/5Qp1/8/6P1/3r3P/7K/5P2/8 b - - 1 38",
    "after": "7k/3r1Qp1/8/6P1/3r3P/7K/5P2/8 w - - 2 39",
    "baseline": [
      178,
      314
    ],
    "page": 132,
    "kind": "Missed counterplay",
    "note": "Giri attacks the queen, but White can escape with check. Follow 39.Qe8+ Kh7 40.Qh5+ Kg8 41.g6. Stockfish suggests 38…Rd3+ first, forcing White to deal with a check before continuing the attack.",
    "best": [
      167,
      [
        "Rd3+",
        "f3",
        "R3d5",
        "Kg3",
        "Rb5",
        "Kg4",
        "Rdb8",
        "f4"
      ]
    ],
    "reply": [
      466,
      [
        "Qe8+",
        "Kh7",
        "Qh5+",
        "Kg8",
        "g6",
        "Rd1",
        "Qh7+",
        "Kf8"
      ]
    ]
  },
  {
    "flag": "Caruana – Giri · 41…Re4 · 1.03 pawn swing · Compare Rd1 Qh7+ Kf8 h5",
    "before": "6k1/3r2p1/6P1/7Q/3r3P/7K/5P2/8 b - - 0 41",
    "after": "6k1/3r2p1/6P1/7Q/4r2P/7K/5P2/8 w - - 1 42",
    "baseline": [
      379,
      482
    ],
    "page": 132,
    "kind": "Game move under pressure",
    "note": "The rook leaves d4, but White can keep checking with 42.Qh7+ Kf8 43.Qh8+ Ke7 44.Qxg7+. Stockfish gives 41…Ra4 as a tougher defense. White was already well ahead before this move.",
    "best": [
      484,
      [
        "Ra4",
        "Kg3",
        "Rf7",
        "gxf7+",
        "Kf8",
        "Qc5+",
        "Kxf7",
        "Qh5+"
      ]
    ],
    "reply": [
      582,
      [
        "Qh7+",
        "Kf8",
        "Qh8+",
        "Ke7",
        "Qxg7+",
        "Ke6",
        "Qf8",
        "Re2"
      ]
    ]
  },
  {
    "flag": "Caruana – Giri · 45.Qh8 · 0.93 pawn swing · Compare Qf8 Red4 f3 Rd1",
    "before": "8/3r2Q1/4k1P1/8/4r2P/7K/5P2/8 w - - 1 45",
    "after": "7Q/3r4/4k1P1/8/4r2P/7K/5P2/8 b - - 2 45",
    "baseline": [
      470,
      377
    ],
    "page": 132,
    "kind": "Game finish",
    "note": "The queen stays close to the passed g-pawn. Watch how White handles the last rook check. After 45…Rd3+ 46.Kh2 Giri resigned. Stockfish prefers 45.Qf8, but both queen moves leave White with a winning advantage in this search.",
    "best": [
      499,
      [
        "Qf8",
        "Re2",
        "f4",
        "Ra7",
        "Kg4",
        "Rg2+",
        "Kh5",
        "Ra5+"
      ]
    ],
    "reply": [
      453,
      [
        "Rd3+",
        "Kh2",
        "Rd7",
        "Kg3",
        "Kf5",
        "Qf8+",
        "Kxg6",
        "h5+"
      ]
    ]
  },
  {
    "flag": "Caruana – Tomashevsky · 17…Rfd8 · 0.93 pawn swing · Compare Qd6 Nxd4 Bxc4 Qxc4",
    "before": "r4rk1/2p1qpp1/p3bn1p/P3p3/1pBbP3/1N5P/1PP1QPP1/R1B1R1K1 b - - 1 17",
    "after": "r2r2k1/2p1qpp1/p3bn1p/P3p3/1pBbP3/1N5P/1PP1QPP1/R1B1R1K1 w - - 2 18",
    "baseline": [
      28,
      121
    ],
    "page": 32,
    "kind": "Game move",
    "note": "The rook backs up the bishop on d4. White can still play 18.Nxd4! After 18…Bxc4, use 19.Nf5 to attack the queen on e7 and improve the knight with tempo. Stockfish prefers 17…Qd6, moving the queen away from the knight’s attack.",
    "best": [
      30,
      [
        "Qd6",
        "Nxd4",
        "Bxc4",
        "Qxc4",
        "Qxd4",
        "Qc6",
        "Qd6",
        "Qxd6"
      ]
    ],
    "reply": [
      105,
      [
        "Nxd4",
        "Bxc4",
        "Nf5",
        "Qe6",
        "Qf3",
        "Ne8",
        "b3",
        "Bb5"
      ]
    ]
  }
];
