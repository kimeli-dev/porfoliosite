/* Each theme is one field colour, one accent, one support colour, and the building paints.
   Copy a block and change the values to make your own.
   Dark themes set `dark: true`; `ink` is then the light text colour and `night` the blueprint ground.
   `glow` makes windows and headlights shine, `windows` are the colours of the lights inside, and `wet` is how
   strongly the road reflects. `car` is the paint on the car and `horizon` the sky low down. */
window.THEMES = {
  indigo: {
    dark: true, glow: 2.4,
    field: '#171452', horizon: '#4640c4', ground: '#211e66', road: '#2d2a7c', ink: '#f0f1ff', paper: '#16134c', accent: '#6a61ff', support: '#3a33d6', hot: '#c6c2ff', line: '#e8eaff',
    night: '#342cdc', shade: '#080624', finale: '#16134c', spark: '#86c5ff', letters: '#cdcfff', sun: '#e6e3ff', cloud: '#3d38a6', panels: ['#231f78', '#3731b8'],
    car: '#ff5a1f', warm: '#ffc27a', wet: 0.9, windows: ['#ffd196', '#ffe6bd', '#ffbd75', '#cdd6ff'],
    light: { color: '#d6dbff', sun: 2.5, sky: '#a3aaff', floor: '#2a2780', hemi: 1.35 },
    buildings: { wall: '#5a52f5', accent: '#8079ff', support: '#4a44dc', paper: '#d5d8fb', stone: '#a3a6e6', roof: '#453fb8', dark: '#2c2a70', glass: '#d3d9ff', leaf: '#3a6cc4', field: '#ffffff', far: '#2b2884' }
  },
  // The light half of the toggle: the same street by day.
  daylight: {
    field: '#c9ceff', horizon: '#f2f1ff', ground: '#d6d9ff', road: '#989ce4', ink: '#17134a', paper: '#f7f7ff', accent: '#4f46f0', support: '#dfe1ff', hot: '#ffe0ae', line: '#ffffff',
    night: '#4a41ec', shade: '#2a2570', finale: '#c9ceff', onFinale: '#17134a', spark: '#4f46f0', letters: '#4f46f0', sun: '#ffb31a', cloud: '#ffffff', panels: ['#cdd1ff', '#b9bdfb'],
    car: '#ff5a1f', wet: 0.3, warm: '#ffb84d', plan: '#4f46f0', sign: '#4f46f0', crane: '#ffb13d',
    light: { color: '#fff6e4', sun: 2.7, sky: '#e6e8ff', floor: '#b0b3ee', hemi: 1.35 },
    buildings: { wall: '#6a62f7', accent: '#4f46f0', support: '#918dff', paper: '#ffffff', stone: '#ebebff', roof: '#3a33b8', dark: '#262068', glass: '#2d3186', leaf: '#3fa07e', field: '#ffc46b', far: '#b4b8f6' }
  },
  noon: {
    car: '#b5371e', wet: 0.16,
    field: '#f5d22c', ground: '#eec41c', road: '#d9ab12', ink: '#10241d', paper: '#f4f6f1', accent: '#b5371e', support: '#93c5e6', hot: '#ffe14a', line: '#e6f2ea',
    buildings: { wall: '#cf4a2c', accent: '#b5371e', support: '#6fb0dd', paper: '#fbf7e6', stone: '#f0dfa4', roof: '#7c2a1a', dark: '#17332a', glass: '#1f4a45', leaf: '#2f7a4d', field: '#f5d22c', far: '#e9b91a' }
  },
  harbour: {
    car: '#bd3420', wet: 0.16,
    field: '#7cc6e6', ground: '#6bb9dc', road: '#559fc4', ink: '#0c2233', paper: '#f5f8f9', accent: '#bd3420', support: '#f6cb4a', hot: '#ffd75e', line: '#e2f1f8',
    buildings: { wall: '#d94f35', accent: '#bd3420', support: '#f3c23a', paper: '#ffffff', stone: '#dcebf0', roof: '#1f4a63', dark: '#12324a', glass: '#1d4d6b', leaf: '#23806f', field: '#f6cb4a', far: '#62b0d4' }
  },
  rose: {
    car: '#1d5f4f', wet: 0.16,
    field: '#f3a9b4', ground: '#eb99a6', road: '#d98292', ink: '#2a1120', paper: '#fbf7f5', accent: '#1d5f4f', support: '#f5d565', hot: '#ffc9d1', line: '#fbe8ea',
    buildings: { wall: '#2b7a66', accent: '#1d5f4f', support: '#f3c945', paper: '#fffaf5', stone: '#f8dcd6', roof: '#7d2440', dark: '#3a1a2d', glass: '#5a2a45', leaf: '#3a8a5e', field: '#f3a9b4', far: '#e48d9c' }
  }
};
