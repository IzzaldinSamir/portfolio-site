# The fibre

The picture that opens and closes the site is a computer render, not a photograph. A small path tracer (`fibre.glsl`) traces light through a glass fibre with a glowing core and a translucent heather sleeve.

| File | What it does |
| --- | --- |
| `fibre.glsl` | Scene, materials, studio lights and lens |
| `render.mjs` | Renders the eight masters: broken and spliced, light and dark, wide and phone |
| `encode.sh` | Turns the masters into the AVIF and WebP files in `assets/img` |

```sh
npm install --no-save playwright-core@1.66.1        # uses the installed Microsoft Edge
node render.mjs masters                      # 16-bit PNG, 3840 x 720 and 1320 x 720; about a minute per wide image on a desktop GPU
bash encode.sh masters ../../assets/img      # needs ffmpeg with libaom and libwebp
python ../scripts/verify_site.py --rehash    # after replacing the old fibre-*.avif and fibre-*.webp
```

`node render.mjs draft broken-dark 100` renders one noisy draft quickly.

On Windows the launcher checks the tested Playwright bundle before starting Edge and uses a fresh temporary profile. Revalidate Chromium launch arguments and Windows Security events before upgrading Playwright.

The background of each master is `--bg` of its theme, so change both together. `encode.sh` adds a tiny red and blue offset, because browsers otherwise decode the dark background one step off.

The masters are 59 MB, so they are kept outside the repository. These are their SHA-256 checksums:

```text
a7e2514db1aae0dac61b02731d5a4cfdc01675630bacb9fd455d95aa5467f045  fibre-broken-dark.png
6b23b485f2d55863fe20333a73f08f56d6fdba832f9a4f173aa33fa6c6ad738c  fibre-broken-light.png
4ae9e06a6ff9e5df202949c3d84c0300f6921571780d6ceb5190a9ff9fb69848  fibre-broken-phone-dark.png
a056580f36241884647d179caa4dbea24e3af6ff9b5e5b456720e21abd9ad2f8  fibre-broken-phone-light.png
9fb239f7b76f06ccf800156a5a3899c8fea5c06074d6a96da154e62581feb16a  fibre-spliced-dark.png
16afd347f1f9bc3cae4d27310973c61a000ed9b386f1b52da498d9fd2ad23b2b  fibre-spliced-light.png
fb5b9c92fc3641795ce3395a1695d255034b77a6850b7d22567a095d7ec5d9a5  fibre-spliced-phone-dark.png
f0549c1d62dec8918e299d05b6e2a28cd8ced2111c17306717aec81a9123da9c  fibre-spliced-phone-light.png
```
