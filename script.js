const express = require('express');

const puppeteer = require('puppeteer');

const fs = require('fs');

const path = require('path');

const http = require('http');

const socketIo = require('socket.io');



// Import modules

const { config } = require('./config');

const { loginToWebsite } = require('./services/auth');

const { emitStatus } = require('./services/socket');

const { saveDataToFile } = require('./services/file');



// Create Express app

const app = express();

const server = http.createServer(app);

const io = socketIo(server);



// Serve static files

app.use(express.static(path.join(__dirname, 'public')));



// Create public directory if it doesn't exist

if (!fs.existsSync(path.join(__dirname, 'public'))) {

  fs.mkdirSync(path.join(__dirname, 'public'));

}



// Store data

let alumniData = [];

let stats = {

  totalClasses: 0,

  currentClass: '',

  totalClassesProcessed: 0,

  totalCourses: 0,

  currentCourse: '',

  totalCoursesProcessed: 0,

  totalAlumni: 0

};



/**

 * Process all courses within a class

 */

async function processCourses(page, classTitle) {

  const courseSelector = '[ng-click*="count_obj2.key"]';

  

  try {

    await page.waitForSelector(courseSelector);

    const totalCourseCards = (await page.$$(courseSelector)).length;

    console.log(`Found ${totalCourseCards} courses in class "${classTitle}"`);

    emitStatus(io, `Found ${totalCourseCards} courses in class "${classTitle}"`);

    

    stats.totalCourses += totalCourseCards;

    

    for (let courseIndex = 0; courseIndex < totalCourseCards; courseIndex++) {

      await page.waitForSelector(courseSelector);

      const courseCards = await page.$$(courseSelector);

      const currentCourseCard = courseCards[courseIndex];

      

      // Get course title

      const courseTitle = await currentCourseCard.$eval('span', el => el.textContent.trim());

      console.log(`Processing course: ${courseTitle} (${courseIndex + 1}/${totalCourseCards})`);

      emitStatus(io, `Processing course: ${courseTitle} (${courseIndex + 1}/${totalCourseCards})`);

      

      stats.currentCourse = courseTitle;

      

      // Click on the course card

      await currentCourseCard.click();

      

      // Process members within this course

      await processMembers(page, classTitle, courseTitle);

      

      // Go back to the course listing

      await page.goBack();

      console.log(`Completed course: ${courseTitle}`);

      emitStatus(io, `Completed course: ${courseTitle}`);

      

      stats.totalCoursesProcessed++;

    }

  } catch (error) {

    console.error(`Error processing courses for class "${classTitle}":`, error);

    emitStatus(io, `Error processing courses for class "${classTitle}": ${error.message}`);

  }

}



/**

 * Process members within a course

 */

async function processMembers(page, classTitle, courseTitle) {

  try {

    // Wait for member cards to load

    await page.waitForSelector('.maximize-width.border-box.padding-12');

    const memberCards = await page.$$('.maximize-width.border-box.padding-12');

    

    // Get the clean course name

    await page.waitForSelector('.font-16.font-xs-14.mdl-typography--font-medium');

    const fullCourseText = await page.$eval(

      '.font-16.font-xs-14.mdl-typography--font-medium', 

      el => el.textContent.trim()

    );

    

    // Extract just the course name from the text

    const courseNameMatch = fullCourseText.split(',');

    const courseName = courseNameMatch.length > 1 ? courseNameMatch[1].trim() : courseTitle;

    

    console.log(`Found ${memberCards.length} alumni in course "${courseName}"`);

    emitStatus(io, `Found ${memberCards.length} alumni in course "${courseName}"`);

    

    // Batch alumni data to emit

    let batchSize = 20;

    let currentBatch = [];

    

    // Process each member card

    for (let i = 0; i < memberCards.length; i++) {

      const card = memberCards[i];

      

      try {

        const name = await card.$eval('a.link-detail', el => el.textContent.trim());

        

        let location = "Unknown";

        try {

          location = await card.$eval('div.overflow-ellipsis', el => el.textContent.trim());

        } catch (err) {

          // Location element not found, keep default "Unknown"

        }

        

        // Create alumni record

        const alumniRecord = {

          name: name,

          location: location,

          class: classTitle,

          course: courseName

        };

        

        // Add to overall data

        alumniData.push(alumniRecord);

        

        // Add to current batch

        currentBatch.push(alumniRecord);

        

        // Emit batch if we've reached batch size or this is the last item

        if (currentBatch.length >= batchSize || i === memberCards.length - 1) {

          io.emit('newAlumni', currentBatch);

          currentBatch = [];

        }

        

        stats.totalAlumni++;

        

        if (config.logProgress && (i % 10 === 0 || i === memberCards.length - 1)) {

          console.log(`Processed ${i + 1}/${memberCards.length} alumni in "${courseName}"`);

          emitStatus(io, `Processed ${i + 1}/${memberCards.length} alumni in "${courseName}"`);

        }

      } catch (error) {

        console.error(`Error processing alumni #${i + 1} in course "${courseName}":`, error);

        emitStatus(io, `Error processing alumni #${i + 1} in course "${courseName}": ${error.message}`);

      }

    }

  } catch (error) {

    console.error(`Error processing members in course "${courseTitle}":`, error);

    emitStatus(io, `Error processing members in course "${courseTitle}": ${error.message}`);

  }

}



/**

 * Main scraper function

 */

async function scrapeAlumniData() {

  console.log('Starting the alumni data scraper...');

  emitStatus(io, 'Starting the alumni data scraper...');

  

  const browser = await puppeteer.launch({ 

    headless: config.debugMode ? false : true,

    args: [

      '--no-sandbox', 

      '--disable-setuid-sandbox',

      '--disable-features=site-per-process',

      '--disable-web-security'

    ],

    defaultViewport: null,

    slowMo: config.debugMode ? 50 : 0

  });

  

  try {

    const page = await browser.newPage();

    

    // Set timeout for navigation

    page.setDefaultNavigationTimeout(60000);

    

    // Enable console logging from the browser

    page.on('console', msg => console.log(`Browser console: ${msg.text()}`));

    

    // Navigate to the website

    console.log(`Navigating to ${config.url}`);

    emitStatus(io, `Navigating to ${config.url}`);

    await page.goto(config.url);

    

    // Login process

    await loginToWebsite(page, io, config);

    

    // Wait for the main content to load

    console.log('Waiting for main content to load...');

    emitStatus(io, 'Waiting for main content to load...');

    const classSelector = '[ng-click*="select_in_level"]';

    await page.waitForSelector(classSelector);

    

    // Get total number of class cards

    const totalClassCards = (await page.$$(classSelector)).length;

    console.log(`Found ${totalClassCards} class cards`);

    emitStatus(io, `Found ${totalClassCards} class cards`);

    stats.totalClasses = totalClassCards;

    

    // Iterate through each class

    for (let classIndex = 0; classIndex < totalClassCards; classIndex++) {

      // Need to re-select cards on each iteration as the DOM may have changed

      await page.waitForSelector(classSelector);

      const classCards = await page.$$(classSelector);

      const currentClassCard = classCards[classIndex];

      

      // Get class title

      const classTitle = await currentClassCard.$eval('span', el => el.textContent.trim());

      console.log(`Processing class: ${classTitle} (${classIndex + 1}/${totalClassCards})`);

      emitStatus(io, `Processing class: ${classTitle} (${classIndex + 1}/${totalClassCards})`, 

                 Math.round((classIndex / totalClassCards) * 100));

      

      stats.currentClass = classTitle;

      

      // Click on the class card

      await currentClassCard.click();

      

      // Process courses within this class

      await processCourses(page, classTitle);

      

      // Go back to the main page

      await page.goBack();

      console.log(`Completed class: ${classTitle}`);

      emitStatus(io, `Completed class: ${classTitle}`, 

                 Math.round(((classIndex + 1) / totalClassCards) * 100));

      

      stats.totalClassesProcessed++;

    }

    

    // Save the collected data

    saveDataToFile(alumniData, config.outputFile);

    

    console.log('Scraping completed successfully!');

    emitStatus(io, 'Scraping completed successfully!', 100);

    

    return alumniData;

  } catch (error) {

    console.error('Error during scraping:', error);

    emitStatus(io, `Error during scraping: ${error.message}`);

  } finally {

    await browser.close();

    console.log('Browser closed');

    emitStatus(io, 'Browser closed');

  }

}



// Set up Express routes

app.get('/', (req, res) => {

  res.sendFile(path.join(__dirname, 'public', 'index.html'));

});



app.get('/scrape', async (req, res) => {

  try {

    // Reset data if we're starting a new scrape

    alumniData = [];

    stats = {

      totalClasses: 0,

      currentClass: '',

      totalClassesProcessed: 0,

      totalCourses: 0,

      currentCourse: '',

      totalCoursesProcessed: 0,

      totalAlumni: 0

    };

    

    // Start the scraping in the background

    emitStatus(io, 'Starting scraping process...', 0);

    res.send('Scraping process has been initiated. Please return to the main page to view progress.');

    

    scrapeAlumniData()

      .then(data => {

        console.log(`Scraping completed with ${data ? data.length : 0} records.`);

      })

      .catch(err => {

        console.error('Scraping process failed:', err);

        emitStatus(io, `Scraping process failed: ${err.message}`);

      });

  } catch (error) {

    res.status(500).send(`Error: ${error.message}`);

  }

});



app.get('/data', (req, res) => {

  res.json(alumniData);

});



app.get('/stats', (req, res) => {

  res.json(stats);

});



// Socket.io connection

io.on('connection', (socket) => {

  console.log('A user connected');

  

  // Send current data to the newly connected client

  if (alumniData.length > 0) {

    socket.emit('newAlumni', alumniData);

  }

  

  // Send current status

  socket.emit('status', { 

    message: `Connected. ${alumniData.length} alumni records collected so far.`

  });

  

  socket.on('disconnect', () => {

    console.log('A user disconnected');

  });

});



// Start the server

server.listen(config.port, () => {

  console.log(`Alumni Scraper server started on port ${config.port}`);

  console.log(`- Visit http://localhost:${config.port} to view real-time scraping data`);

  console.log(`- Visit http://localhost:${config.port}/scrape to start scraping`);

});



// Handle graceful shutdown

process.on('SIGINT', () => {

  console.log('Shutting down server...');

  server.close(() => {

    console.log('Server closed');

    process.exit(0);

  });

});



// Export for testing

module.exports = { app, server, scrapeAlumniData };



// Auto-start scraping if this file is run directly

if (require.main === module) {

  console.log('Auto-starting scraper...');

  scrapeAlumniData();

}