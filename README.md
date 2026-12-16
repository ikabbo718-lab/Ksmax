# Sur Player

Offline-e chole emon ekta chhoto music player. Nijer phone/PC-r audio file add kore shunben.

## Cholanor niyom
1. Zip extract korun.
2. Terminal-e folder-e giye `bash start.sh` (Windows-e `python server.py`).
3. Browser-e http://localhost:8000 khulun.

`index.html` shorasori double click korleo khulte pare, kintu cache (offline) kaj korbe na.

## Inspiration
| Repo | Ki idea nilam |
|---|---|
| OpenSpot | Offline shona, favorite, search, login chhara |
| Vovoca | Nijer gaan add kora, web player |
| Gyawun | Dark/light theme, queue-style controls |

Kono repo-r code copy kora hoyni.

## HTML (`index.html`)
Page-er kathamo: header, search, "+ Gaan add", Shob/Favorite tab, gaan-er list, niche player, `<audio>` element.

## CSS (`style.css`)
`:root`-e color variable; `.light` class diye theme bodlay. Flexbox layout, mobile-e o thik thake.

## JavaScript (`script.js`)
| Function | Kaj |
|---|---|
| `openDB`, `store` | IndexedDB-te gaan save/porha |
| `render`, `visible` | List dekhano, search o favorite filter |
| `addFiles`, `remove`, `toggleFav` | Gaan add, delete, favorite |
| `play`, `step`, `toggle` | Play, next/previous, shuffle, pause |

Space chaple play/pause.

## Cache (`sw.js`)
Service worker app-er file cache kore. Online thakle notun file ane, offline hole cache theke dey.
Gaan cache-e na, IndexedDB-te thake. Browser data clear korle gaan-o muche jabe, tai original file rekhe din.
File bodlale `CACHE`-er version barate paren.

## Bash (`start.sh`)
Python khuje `server.py` chalay. Onno port: `bash start.sh 9000`.

## Python (`server.py`)
Shudhu standard library, kichu install lage na. Server shudhu ei computer-e (`127.0.0.1`) khole.

## Simabaddhota
- Online gaan shudhu Jamendo theke (devportal.jamendo.com-er free Client ID lage). Download shudhu artist allow korle.
- Phone-e install/offline-er jonno HTTPS hosting (jemon GitHub Pages) lagbe.

## Notun feature
- Server tab: `music/` folder-er gaan (`python3 server.py` ba `php -S localhost:8000`).
- HTTPS: `bash start.sh 8443 https` (self-signed, browser warning dibe). Phone-e install-er jonno asol HTTPS hosting lagbe.
- Metadata: MP3 ID3 title, artist, cover. Memory: last gaan o settings. Backup: `.surbak` file.
