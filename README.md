# rafaelalmeida.pt

Static personal website for Rafael Almeida (`https://rafaelalmeida.pt`).

- Pure static HTML, CSS, and vanilla JavaScript in `public/`
- Self-hosted variable fonts (Source Serif 4, Public Sans, JetBrains Mono)
- Zero build step, zero third-party trackers, RSS feed at `/feed.xml`

## Local preview

```bash
python3 -m http.server 8081 -d public
```

## Deployment

Deployed via Netlify using [netlify.toml](./netlify.toml) (`publish = "public"`, no build command).
