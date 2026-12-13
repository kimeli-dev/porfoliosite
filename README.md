# Project street

A portfolio where every project is a building. Scrolling takes the street from solid,
to blueprint and back, then the car pulls up, its door opens and the dashboard screen
lists the projects. One more scroll takes you into that screen, where they fill the window.

Open `index.html` in a browser. There is nothing to install or build.

## Make it yours

Everything you would normally change is in `content.js`: your name, the sentences, the
projects, the contact links and the theme. The glass lettering, the stack and the 3D street
are all worked out from it. `plotSign` is the lettering on the roof in the last scene and `boardTitle` the heading on the computer screen.

### Add a project

Add a block to `projects`:

```js
{
  name: 'My new app',
  building: 'factory',
  kind: 'Web application',
  summary: 'What it does, in one sentence.',
  details: ['Something worth knowing', 'Something else'],
  stack: ['Python', 'Flask'],
  role: 'Solo project',
  links: [{ label: 'Live site', url: 'https://example.com' }],
  screen: { type: "receipt", title: "Receipt", lines: [{ text: "Item", amount: "10" }], total: "10" },  // optional, see js/screens.js
  image: "images/my-app.png"        // optional screenshot
}
```

Buildings: `clock`, `phone`, `hostel`, `bank`, `shop`, `network`, `tower`, `factory`, `house`.
To draw your own, add a function to `js/buildings.js`. Its moving pieces, such as the
spinning coins, go in `alive` in the same file.

### Change the colours

The button in the corner switches between `theme` (dark) and `lightTheme` in `content.js`, and remembers the choice.
The themes are `indigo`, `daylight`, `noon`, `harbour` and `rose`. To preview one without editing,
add `?theme=rose` to the address. New themes go in `js/themes.js`, where `car` sets the 911's paint and `spyder` the open car's (yellow if you leave it out).

### If you change the name

Also update the `<title>` and description at the top of `index.html`. Search engines and link
previews read those.

## Files

| File | What it does |
| --- | --- |
| `content.js` | All the words, projects and links |
| `js/themes.js` | Colour themes |
| `js/buildings.js` | The 3D building library |
| `js/car911.js` | The two cars that take turns in the opening scene, modelled on the Porsche 911 and, without a roof and with doors that swing up, the 918 Spyder. The names and shapes belong to Porsche AG |
| `js/logos.js` | The logo and colour of each tool in the stack. A tool that is not in it gets its first letters |
| `js/cockpit.js` | The inside of those cars: seats, wheel, and the dashboard screen that leads to the projects |
| `js/car.js` | The car in the closing scene, a BMW-style coupe, and the parts both cars share. BMW's name and roundel belong to BMW AG |
| `js/scene.js` | The street and the project panel |
| `js/site.js` | The last scene, where a crane builds on the empty plot |
| `js/leap.js` | The light that drops from the sign, and the car's jump towards the camera |
| `js/contacts.js` | The contact cubes: packed in the boot of the car, then round the building and onto the screen in the top room |
| `js/computer.js` | The computer in the top room: the screen with its terminal, the tower, the keyboard |
| `js/glass.js` | The frosted glass lettering |
| `js/loader.js`, `css/loader.css` | The loading screen |
| `js/draft.js` | The name arriving: drawn like a plan, then filled with glass |
| `js/burst.js` | What flies out of the car's screen when the projects open |
| `js/shatter.js` | The name breaking into shards as you scroll |
| `js/screens.js` | The floating app screens |
| `js/page.js` | Turns `content.js` into the page |
| `js/message.js` | The message form in the contact section |
| `js/main.js` | Connects scrolling to the scenes |
| `css/style.css` | Layout and type |
| `css/switch.css` | The day and night switch, and the ring of light when the colours change |
| `vendor/`, `fonts/` | three.js (MIT) and Archivo (OFL), stored locally. `vendor/three-entry.js` explains how to rebuild three.js |

## Put it online

Upload the folder as it is to any static host, such as GitHub Pages, Netlify or Vercel.

Visitors who ask for reduced motion get a still version, and browsers without WebGL get a
plain page with all the same text.
