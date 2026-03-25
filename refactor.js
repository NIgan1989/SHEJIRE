const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf8');

// The regex will remove KAZAKH_PROVERBS and the HomeSection function
content = content.replace(/const KAZAKH_PROVERBS = \[\s*[\s\S]*?function HomeSection\([\s\S]*?\{\s*[\s\S]*?\n\}\n/m, '');

// Add the import statement
content = content.replace(
  "import ProfileSection from './components/ProfileSection';",
  "import ProfileSection from './components/ProfileSection';\nimport HomeSection from './components/HomeSection';"
);

fs.writeFileSync('src/App.tsx', content);
fs.unlinkSync('refactor.js');
console.log('Successfully refactored HomeSection');
