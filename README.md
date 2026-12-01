# University Lost & Found — recovered Figma source code

This project contains the React + TypeScript frontend recovered from the uploaded Figma `.fig` export.

## Requirements
- Node.js 20.19+ (Node.js 22 recommended)
- npm

## Run on Windows
1. Extract this ZIP file.
2. Open the extracted `recovered_lost_found` folder in VS Code.
3. Open Terminal → New Terminal.
4. Run:
   ```bash
   npm install
   npm run dev
   ```
5. Open the local URL printed by Vite (usually `http://localhost:5173`).

## Important implementation notes
- This is the recovered React frontend and prototype interaction code.
- The current sign-in and AI matching experience is prototype/demo behavior; it is not connected to a production authentication service or persistent backend database.
- The report form currently supports image file selection and preview. A real camera capture flow, AI image recognition, image embeddings, database persistence, and secure user accounts still need to be implemented.
- The existing UI and styling are preserved as the starting point for those additions.

## Main files
- `src/App.tsx` — application pages and interactions
- `src/index.css` — visual design and responsive styling
- `src/main.tsx` — React entry point
- `package.json` — dependencies and scripts
