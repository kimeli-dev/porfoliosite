/* Everything on the site comes from this file. Edit the words, save, refresh.

   Add a project to the list and it gets its own building on the street, its own panel,
   and its tools appear in the stack section.

   `summary` is one sentence: what the project does for people. A project can also have
   `details`, a short list of points.

   `screen` is the floating app screen; the layouts are listed in js/screens.js.

   Buildings you can use:
     clock   phone   hostel   bank   shop   network   arena   tower   factory   house

   Themes:  'indigo' (night)   'daylight' (indigo by day)   'noon' (yellow)   'harbour' (blue)   'rose' (pink)  */

window.PORTFOLIO = {
  // The button in the corner switches between these two.
  theme: 'indigo',
  lightTheme: 'daylight',

  name: 'Dev Kimeli',
  intro: 'I build apps, web software and games.',

  // Three short lines that appear as the opening scene plays.
  story: [
    'Every building is a project. Pick one.',
    'Underneath: data, rules, a screen.',
    'I start with the frame.'
  ],

  statement: 'I build software that removes small, daily annoyances.',

  projectsTitle: 'Projects',
  screensNote: 'App screens are illustrations with sample data.',
  projects: [
    {
      name: 'Sessionly',
      building: 'clock',
      kind: 'Windows app',
      summary: 'Reminds you of online classes and opens the link, so you never miss one.',
      stack: ['Python', 'PySide6'],
      role: 'solo project',
      screen: {
        type: 'schedule', title: 'Next session', big: 'in 5 min',
        rows: [{ time: '10:00', text: 'Software Engineering', note: 'Zoom' }, { time: '13:30', text: 'Team meeting', note: 'Google Meet' }, { time: '16:00', text: 'Study group', note: 'Teams' }],
        action: 'Open link'
      },
      links: [{ label: 'Code on GitHub', url: 'https://github.com/kimeli-dev/classmate' }]
      // image: 'images/sessionly.png'   <- any project can also show a screenshot
    },
    {
      name: 'ChapaaTrack',
      building: 'phone',
      kind: 'Android app',
      summary: 'Shows students where their money goes, even offline.',
      stack: ['Kotlin', 'Jetpack Compose', 'Room', 'SQLite'],
      role: 'coursework',
      screen: {
        type: 'bars', title: 'This week', big: 'KES 2,340',
        values: [220, 410, 180, 520, 360, 450, 200], labels: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
        meter: { text: 'Food budget, 64% used', value: 0.64 }
      },
      links: []
    },
    {
      name: 'Applause Cubes',
      building: 'arena',
      kind: 'Unity game',
      summary: 'A quick physics game: the harder two cubes crash, the bigger the burst.',
      stack: ['C#', 'Unity'],
      role: 'coursework',
      screen: {
        type: 'cubes', title: 'Impacts', action: 'Launch',
        speed: 8.5, variation: 0.08, colors: ['#00e6ff', '#ff2ed1']
      },
      links: []
    },
    {
      name: 'Smart Hostel',
      building: 'hostel',
      kind: 'Web app',
      summary: 'Replaces the paper room register and shows which rooms are free.',
      stack: ['React', 'Node.js', 'Express', 'SQLite', 'Docker'],
      role: 'team of five (I built the API and dashboards)',
      screen: {
        type: 'rooms', title: 'Room occupancy', big: '31 / 48',
        cells: [1, 1, 0.5, 1, 0, 1, 1, 0.5, 1, 1, 0.5, 0, 1, 1, 0.5, 1, 0, 1, 0.5, 1, 0.5, 0.5, 0, 0]
      },
      links: []
    },
    {
      name: 'Spending Tracker',
      building: 'bank',
      kind: 'Web dashboard',
      summary: 'Paste in your payment messages. It picks out each amount and date, then sorts the spending by category.',
      stack: ['JavaScript', 'Node.js', 'Express'],
      role: 'solo project',
      screen: {
        type: 'split', title: 'This month', big: 'KES 18,450',
        rows: [{ text: 'Food', amount: '9,200', value: 1 }, { text: 'Bills', amount: '5,750', value: 0.63 }, { text: 'Transport', amount: '3,500', value: 0.38 }],
        trend: [11, 14, 12, 17, 15, 18.4, 16.5], trendText: 'Dashed: next month’s forecast'
      },
      links: []
    },
    {
      name: 'Miami Supermarket',
      building: 'shop',
      kind: 'Android app',
      summary: 'Adds up the shopping and writes the receipt.',
      stack: ['Java', 'Android SDK'],
      role: 'practice project',
      screen: {
        type: 'receipt', title: 'Receipt',
        lines: [{ text: 'Bread x 2', amount: '130.00' }, { text: 'Milk x 3', amount: '180.00' }, { text: 'Eggs (tray)', amount: '420.00' }],
        total: 'KES 730.00'
      },
      links: []
    },
    {
      name: 'University Ontology',
      building: 'network',
      kind: 'Knowledge model',
      summary: 'Maps how a university fits together, so other software can read it.',
      stack: ['Python', 'Owlready2', 'OWL'],
      role: 'coursework',
      screen: {
        type: 'links', title: 'Linked facts',
        facts: [['University', 'has school', 'School'], ['School', 'has department', 'Department'], ['Department', 'offers', 'Programme'], ['Student', 'enrolled in', 'Programme']]
      },
      links: []
    }
  ],

  stackTitle: 'What I build with',

  // The closing scene: a crane builds on an empty plot. This goes on the roof in lights, and then the car jumps in.
  // One short word works best.
  plotSign: 'BUILT',
  // Three short lines that appear as it goes up.
  plotStory: ['First, a plan.', 'Then it goes up, piece by piece.', 'Lights on. It’s yours.'],

  // The command typed on the computer in the top room, and the heading it prints over the icons.
  boardTitle: 'Contact',
  contactTitle: 'Need something built?',
  contactText: 'Tell me what it should do.',
  // Each link is a logo, chosen from its address. A link with an empty url stays hidden.
  links: [
    { label: 'WhatsApp', url: 'https://wa.me/254790638575' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/solomon-kiptoo-a09973255/' }
  ],
  // The envelope opens a form. The message is passed to your WhatsApp link above.
  message: { label: 'Message', title: 'Send me a message' }
};
