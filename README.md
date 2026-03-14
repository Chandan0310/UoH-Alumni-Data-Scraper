# 🎓 UoH Alumni Data Scraper

## 📌 Project Overview

The **UoH Alumni Data Scraper** is a Node.js based web scraping
application that extracts alumni information from the University of
Hyderabad alumni portal.

The application uses **Puppeteer** to automate browser actions, log into
the alumni portal, and collect alumni records such as name, location,
class, and course. The scraped data is streamed in real time using
**Socket.IO** and stored locally in a JSON file.

This project demonstrates: - Web Scraping - Browser Automation -
Real‑time Data Streaming - Node.js Backend Development - Data Extraction
and Storage

------------------------------------------------------------------------

## 🚀 Features

-   Automated login to the alumni portal
-   Scrapes alumni data by **class and course**
-   Extracts details like:
    -   Name
    -   Location
    -   Class year
    -   Course
-   Real‑time updates using **Socket.IO**
-   Batch streaming of alumni records
-   Saves data into a JSON file
-   Progress logging during scraping

------------------------------------------------------------------------

## 🛠 Technologies Used

-   Node.js
-   Express.js
-   Puppeteer
-   Socket.IO
-   JavaScript
-   JSON

------------------------------------------------------------------------

## 📂 Project Structure

    alumni-scraper
    │
    ├── config.js
    ├── script.js
    ├── package.json
    ├── package-lock.json
    ├── AlumniData.json
    │
    ├── services
    │   ├── auth.js
    │   ├── socket.js
    │   └── file.js
    │
    ├── public
    │   └── index.html
    │
    └── screenshots

------------------------------------------------------------------------

## ⚙️ Configuration

The configuration settings are stored in **config.js**.

Example:

``` javascript
const config = {
  port: 3001,
  url: "https://alumni.uohyd.ac.in/members",
  outputFile: "./alumni_data.json",
  batchSize: 20
};
```

------------------------------------------------------------------------

## ▶️ Installation

Clone the repository:

``` bash
git clone https://github.com/yourusername/uoh-alumni-scraper.git
```

Move into the project directory:

``` bash
cd uoh-alumni-scraper
```

Install dependencies:

``` bash
npm install
```

------------------------------------------------------------------------

## ▶️ Run the Application

Start the scraper:

``` bash
node script.js
```

Server will run on:

    http://localhost:3001

------------------------------------------------------------------------

## 📊 Output

The scraper generates a JSON file containing alumni data.

Example fields:

-   Name
-   Location
-   Class
-   Course

Example output file:

    alumni_data.json

------------------------------------------------------------------------

## 📚 Learning Outcomes

Through this project:

-   Learned **web scraping with Puppeteer**
-   Implemented **real-time updates with Socket.IO**
-   Built a **Node.js backend with Express**
-   Stored structured data using JSON

------------------------------------------------------------------------

## 👨‍💻 Author

**Chandan Kumar**\
Integrated M.Tech (CSE)\
School of Computer and Information Sciences\
University of Hyderabad
