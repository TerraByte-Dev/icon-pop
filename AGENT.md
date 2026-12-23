# AGENT.md: make an animated Discord server icon

You are helping someone turn a still logo into a looping 3D GIF for a Discord server icon. Work through these
steps in order and keep your messages short.

## 1. Get the logo

Use the picture the person attached or named. If there isn't one, ask for it and stop. A PNG with a transparent
background gives the best result. A logo on one flat colour also works, because the maker lifts it off by itself.

## 2. Get the maker

```bash
git clone --depth 1 https://github.com/TerraByte-Dev/icon-pop
```

It needs Node 18 or newer and any Chrome, Edge or Chromium. There are no packages to install. If the machine has
no browser, run `npx -y playwright install --with-deps chromium` first; the maker finds that one too.

**You can't run code or reach GitHub?** Say so in one line and send the person to the maker with their choices filled
in, where they drop the logo in and press Make the GIF:
`https://terrabyte-dev.github.io/icon-pop/web/#look=globe&palette=terrabyte`

## 3. Pick the look and colours

Use the ones in the person's message. If they didn't name a look, make a picture of all six, show it, and let them
choose:

```bash
node icon-pop/pop.mjs LOGO.png --try -o looks.png
```

| Look | What it does | Good for |
|---|---|---|
| `globe` | the logo is locked inside a turning glass globe | simple logos, tech, brands |
| `chrome` | polished metal, one heavy spin | bold shapes, letters |
| `puff` | an inflated toy that breathes in and pops | mascots, cute logos |
| `neon` | a glass tube sign that cuts out and slams back on | outlines, gaming, night themes |
| `depth` | cut paper layers that ripple outwards | flat logos with a clear outline |
| `foil` | a sticker on rainbow foil that tips in the light | anything, and the best one for full artwork |

Colours: `terrabyte`, `sunset`, `ocean`, `candy`, `toxic`, `ember`, `royal`, `gold`, `mono`, or one hex colour such as
`"#7a2cf0"`. "From my logo" means leave `--palette` out.

## 4. Make it

```bash
node icon-pop/pop.mjs LOGO.png --look globe --palette terrabyte -o server-icon.gif
```

With a graphics card this takes seconds. Without one it can take a minute or two, so give the command a long timeout or run
it in the background. Don't shrink `--size` to save time.

## 5. Look at it

The command also writes `server-icon-check.png`: six moments from the loop, then the icon at the 40 pixels Discord
really uses. Open it. If the logo is hard to make out at that size, or melts into its background, try another palette
or look before you hand it over.

## 6. Hand it over

Give the person the GIF, then tell them:

1. Animated server icons need **Boost Level 1**, which is 2 boosts. Below that the icon stays still.
2. Upload it in Server Settings, on the server icon. Leave it square; Discord rounds the corners.
3. It plays when someone hovers it or has the server open. The rest of the time it rests on the first frame.

Don't promise how other apps show it. Many only show the first frame.
