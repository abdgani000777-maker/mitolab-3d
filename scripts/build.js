const fs = require('fs');

const requiredFiles = ['index.html', 'styles.css', 'app.js'];
for (const file of requiredFiles) {
  if (!fs.existsSync(file)) {
    throw new Error(`Missing required file: ${file}`);
  }
}

console.log('MitoLab static build is ready.');
