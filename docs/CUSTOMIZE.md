# Customize

Open the start page (it opens when EmberTurtle starts, or press the Home button) and press **Customize** in the top right. Everything applies immediately and is remembered.

<p align="center"><img src="../assets/customize.png" alt="The Customize panel on the EmberTurtle start page" width="100%"></p>

## Themes

| Theme | Look |
|---|---|
| **Ember** (default) | Warm charcoal with a dark-orange accent |
| **OLED black** | True black surfaces for OLED screens, orange accent |
| **Grey** | Neutral greys with a light accent |
| **Blue** | Deep navy with a bright blue accent |

## Accent

Auto uses the theme's own accent. Or pick Ember, Amber, Green, Blue, Pink or White.
The accent colors only the active tab edge, focus rings and the shield.

## Search engine

DuckDuckGo is the default. The start page has its own setting, **Start page search**, that switches only its search box to Google. To use Google in the address bar as well, open **Settings, Search** and change **Default search engine**. Google can see what you search while it is selected.

## Make your own theme

Open **Customize**, **Theme editor** and pick 1 to 5 colors. They become a gradient behind the window, and EmberTurtle
works out the rest so text stays readable. Choose **Dark** or **Light** and the color strength, or press **Surprise me**.

**Copy link** gives you a link to your theme. To use someone else's, paste the link in the same place and press **Apply**.

## Features

Everything extra has a switch in **Customize**, **Features**: clock, 24-hour clock, turtle, animations, site icons on pins,
start page on new tabs, and workspaces. Animations also stay off when Windows is set to show less motion.

## Workspaces

Click the workspace name left of the address bar to switch, add, rename or remove. **Ctrl+Shift+1** to **9** switch directly.
Right-click a tab for **Move to workspace**. Pinned tabs show in every workspace. Private windows have no workspaces.
With more than one workspace, closing the last tab opens a new one instead of closing the window, so hidden tabs stay safe.

## Browser icon

**Settings, Appearance, Browser icon** has seven icons. Your choice also shows on the desktop, in the Start menu and on the
taskbar. Windows can take a moment to refresh them.

## Pinned sites

**Add site** adds one, and the cross removes it (with Undo). Drag pins to reorder them, or press **Alt+Left** and **Alt+Right**.

## Tabs

**Vertical** tabs sit in a sidebar on the left. **Horizontal** tabs sit across the top, like a classic browser, and the icon strip on the left is hidden. History and bookmarks are still in the menu.

## Density and bookmarks bar

Compact fits more on screen. The bookmarks bar is hidden by default and can be shown.

## For tinkerers

The settings are ordinary browser preferences. Open `about:config` and search for `emberturtle`:

| Preference | Values |
|---|---|
| `emberturtle.theme` | `ember`, `oled`, `grey`, `blue`, `custom` |
| `emberturtle.colors` | Your theme, such as `d60-e8742a-4c9bff` (dark, strength 60, colors) |
| `emberturtle.feature.*` | `true` or `false` for each feature |
| `emberturtle.accent` | `auto`, `ember`, `amber`, `green`, `blue`, `pink`, `white` |
| `sidebar.verticalTabs` | `true` (vertical) or `false` (horizontal) |
| default search engine | **Settings, Search, Default search engine** |

The theme itself is `chrome/userChrome.css` in your profile (`%APPDATA%\EmberTurtle\Profile`). It is copied from the
install folder on every start, so put your own tweaks in a separate `userChrome-extra.css` and import it,
or edit the source in `profile/chrome/` of this repository and rebuild.
