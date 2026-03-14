/**
 * Authentication service for handling login to the alumni website
 */
const fs = require('fs');
const path = require('path');
const { emitStatus } = require('./socket');

/**
 * Login to the alumni website
 * @param {Object} page - Puppeteer page object
 * @param {Object} io - Socket.io instance
 * @param {Object} config - Application configuration
 */
async function loginToWebsite(page, io, config) {
  console.log('Attempting to log in...');
  emitStatus(io, 'Attempting to log in...');
  
  try {
    // Wait for email input and enter email
    await page.waitForSelector('#email', { timeout: 30000 });
    await page.type('#email', config.email, { delay: 100 });
    
    // Click the email button and wait longer for network activity
    console.log('Submitting email...');
    emitStatus(io, 'Submitting email...');
    await Promise.all([
      page.click('#emailBtn'),
      page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(() => console.log('Navigation timeout after email submit, continuing anyway...'))
    ]);
    
    // Wait for password input with a longer timeout
    console.log('Waiting for password field...');
    emitStatus(io, 'Waiting for password field...');
    
    // Try multiple possible selectors for the password field
    const passwordSelectors = ['#passwordLogin', 'input[type="password"]', 'input[placeholder*="password" i]', '.mdl-textfield__input[type="password"]'];
    
    let passwordFieldFound = false;
    for (const selector of passwordSelectors) {
      try {
        await page.waitForSelector(selector, { timeout: 5000 });
        await page.type(selector, config.password);
        console.log(`Found password field with selector: ${selector}`);
        passwordFieldFound = true;
        break;
      } catch (err) {
        console.log(`Selector ${selector} not found, trying next...`);
      }
    }
    
    if (!passwordFieldFound) {
      // If we can't find the password field by selector, let's try to find it by analyzing the page
      console.log('Trying to find password field by page analysis...');
      emitStatus(io, 'Trying to find password field by page analysis...');
      
      // Make sure the screenshots directory exists
      if (!fs.existsSync(config.screenshotsDir)) {
        fs.mkdirSync(config.screenshotsDir, { recursive: true });
      }
      
      // Take a screenshot to help with debugging
      await page.screenshot({ path: path.join(config.screenshotsDir, 'login-page.png') });
      
      // Get all input fields
      const inputs = await page.$$eval('input', inputs => {
        return inputs.map(input => ({
          id: input.id,
          type: input.type,
          placeholder: input.placeholder,
          name: input.name,
          class: input.className
        }));
      });
      
      console.log('Available input fields:', JSON.stringify(inputs, null, 2));
      
      // Try to find a password field by analyzing attributes
      for (const input of inputs) {
        if (input.type === 'password' || 
            input.id.toLowerCase().includes('password') || 
            input.name.toLowerCase().includes('password') ||
            (input.placeholder && input.placeholder.toLowerCase().includes('password'))) {
          
          const selector = input.id ? `#${input.id}` : 
                           input.name ? `input[name="${input.name}"]` : 
                           `input.${input.class.split(' ').join('.')}`;
                           
          console.log(`Attempting to use password field with selector: ${selector}`);
          
          try {
            await page.type(selector, config.password);
            passwordFieldFound = true;
            break;
          } catch (err) {
            console.log(`Failed to type in ${selector}: ${err.message}`);
          }
        }
      }
    }
    
    if (!passwordFieldFound) {
      throw new Error('Could not find password field');
    }
    
    // Look for submit buttons with different possible selectors
    console.log('Looking for login button...');
    emitStatus(io, 'Looking for login button...');
    const submitButtonSelectors = [
      'button.ladda-button-primary[type="submit"]',
      'button[type="submit"]',
      'button.mdl-button--colored',
      'button.mdl-button',
      'input[type="submit"]',
      'button:contains("Login")',
      'button:contains("Submit")',
      'button:contains("Sign In")'
    ];
    
    let buttonClicked = false;
    for (const selector of submitButtonSelectors) {
      try {
        // First check if the selector exists
        const buttonExists = await page.$(selector);
        if (buttonExists) {
          console.log(`Found login button with selector: ${selector}`);
          await Promise.all([
            page.click(selector),
            page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(e => {
              console.log(`Navigation timeout after button click: ${e.message}`);
            })
          ]);
          buttonClicked = true;
          break;
        }
      } catch (err) {
        console.log(`Selector ${selector} not clickable, trying next...`);
      }
    }
    
    if (!buttonClicked) {
      // If we can't find the button by selector, try to analyze the page
      console.log('Trying to find login button by page analysis...');
      emitStatus(io, 'Trying to find login button by page analysis...');
      
      // Get all buttons
      const buttons = await page.$$eval('button, input[type="submit"]', btns => {
        return btns.map(btn => ({
          id: btn.id,
          type: btn.type,
          text: btn.textContent,
          name: btn.name,
          class: btn.className
        }));
      });
      
      console.log('Available buttons:', JSON.stringify(buttons, null, 2));
      
      // Try each button that looks like a login button
      for (const btn of buttons) {
        if (btn.text && (
            btn.text.toLowerCase().includes('login') || 
            btn.text.toLowerCase().includes('submit') || 
            btn.text.toLowerCase().includes('sign in')) ||
            btn.type === 'submit') {
            
          const selector = btn.id ? `#${btn.id}` : 
                          btn.name ? `button[name="${btn.name}"]` : 
                          `button.${btn.class.split(' ').join('.')}`;
                          
          console.log(`Attempting to click button with selector: ${selector}`);
          
          try {
            await Promise.all([
              page.click(selector),
              page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(e => {
                console.log(`Navigation timeout after button click: ${e.message}`);
              })
            ]);
            buttonClicked = true;
            break;
          } catch (err) {
            console.log(`Failed to click ${selector}: ${err.message}`);
          }
        }
      }
    }
    
    if (!buttonClicked) {
      throw new Error('Could not find login button');
    }
    
    // Check if we are logged in
    try {
      // Wait for an element that indicates successful login
      await page.waitForSelector('[ng-click*="select_in_level"]', { timeout: 30000 });
      console.log('Successfully logged in');
      emitStatus(io, 'Successfully logged in');
    } catch (error) {
      // Take a screenshot to see what happened
      await page.screenshot({ path: path.join(config.screenshotsDir, 'login-failure.png') });
      throw new Error('Login verification failed: ' + error.message);
    }
  } catch (error) {
    console.error('Login failed:', error);
    emitStatus(io, `Login failed: ${error.message}`);
    throw new Error('Failed to log in to the website: ' + error.message);
  }
}

module.exports = { loginToWebsite };