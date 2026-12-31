# Project structure

```text
petal-and-paper/
├── docs/                 # Project documentation
├── public/               # Static files served by Vite
│   └── assets/           # Wrapper, flower, and greenery artwork used by the app
├── src/                  # React and TypeScript source code
│   ├── components/       # Reusable UI components
│   ├── data/             # Bouquet models, layout, and asset metadata
│   ├── App.tsx           # Main application screen
│   ├── exportBouquet.ts  # Bouquet image export logic
│   ├── main.tsx          # React entry point
│   └── styles.css        # Global styles
├── Assets/               # Original/source artwork kept for reference
├── index.html            # Vite HTML entry point
├── package.json          # Scripts and dependencies
├── tsconfig.json         # TypeScript configuration
└── vite.config.ts        # Vite configuration
```

## Asset rule

The application loads artwork from `public/assets` using public URLs. Keep files
needed by the running app there. The top-level `Assets` directory contains the
original reference images and is not imported by the application.

