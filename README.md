# 🎮 SMA Arcade — MERN Stack Browser Gaming Platform

A modern, responsive, database-driven browser gaming platform built using the MERN stack. SMA Arcade allows visitors to discover and play curated HTML5 browser games without registration, while administrators manage games, categories, featured content, and advertisement placements through a dedicated admin dashboard.

**Developed by Syed Muneeb | SMA Technology**

---

## 🌐 Project Overview

SMA Arcade is designed to provide a smooth, accessible, and engaging browser gaming experience.

Unlike static gaming websites, SMA Arcade uses a database-driven catalog and an administrative management system, allowing the platform owner to manage published games and content without modifying application source code for every catalog update.

Visitors can browse games, search by title or genre, explore categories, and launch supported games directly in their browsers.

The platform also includes a dedicated advertisement management system supporting multiple advertising formats.

## ✨ Key Features

### 🎮 Gaming Experience

- Instant browser-based gameplay without user registration.
- Responsive gaming interface for desktop and mobile.
- Dedicated game-playing pages.
- Fullscreen gameplay support.
- Game reload functionality.
- Direct game URL access.
- Related game recommendations.
- Searchable game catalog.
- Category-based game filtering.
- Featured game showcase.
- Individual game descriptions and controls information.
- Game play-count tracking.

### 🗄️ Database & Persistence

- MongoDB Atlas integration.
- Mongoose-based database models.
- Persistent storage for games, categories, and advertisements.
- Database-driven game catalog.
- Admin-managed game publishing.
- Updates and deletions synchronized with database records.
- Existing database games are preserved when the application starts.
- Automatic demo-game seeding has been removed.

**Important:** The platform does not depend on automatically populated demo games. Administrators manage the actual game catalog through the Admin Console.

For local development, a server-side JSON fallback is available when MongoDB is not configured. Production deployment requires MongoDB connectivity.

### 🔐 Admin Dashboard

A dedicated administrative interface provides centralized content management.

**Game Management**

- Add new games.
- Edit existing game information.
- Manage game titles and descriptions.
- Configure game embed URLs.
- Manage thumbnails.
- Assign categories.
- Configure featured games.
- Publish or unpublish games.
- Manage SEO keywords and game metadata.

**Category Management**

- Create categories.
- Update category names.
- Edit descriptions.
- Manage category ordering.

**Advertisement Management**

- Create and manage advertisements.
- Configure advertisement formats.
- Manage sponsor information.
- Configure destination URLs.
- Set advertisement priorities.
- Enable or disable placements.
- Track advertisement impressions and clicks.

### 📢 Advertisement System

SMA Arcade includes a dedicated sidebar advertisement rail.

Supported formats:

| Format | Description                      |
| ------ | -------------------------------- |
| Image  | Banner and promotional images    |
| Video  | Video-based advertisements       |
| HTML   | Custom HTML and AdSense snippets |

Additional functionality:

- Multiple advertisement placements.
- Sponsor information and CTA buttons.
- Advertisement priority management.
- Impression tracking.
- Click tracking.
- Sandboxed custom HTML advertisement rendering.

### 🔒 Security

- Server-side administrator authentication.
- Password hashing using Node.js cryptographic utilities.
- HMAC-signed administrator session tokens.
- Admin tokens maintained in React memory rather than localStorage.
- Protected administrative API operations.
- Login rate limiting.
- HTTP/HTTPS URL validation.
- Restricted iframe sandbox permissions.
- Isolated third-party advertisement content.
- Server-side handling of sensitive environment variables.

### 🚀 SEO & Discoverability

- Dynamic page titles.
- Dynamic meta descriptions.
- Open Graph metadata.
- Twitter/X sharing metadata.
- Schema.org structured data.
- VideoGame JSON-LD for game pages.
- WebApplication JSON-LD for the main portal.
- Dynamic sitemap.xml.
- robots.txt.
- llms.txt.
- Search-friendly game URLs.

---

## 🛠️ Technology Stack

### Frontend

- React.js
- TypeScript
- Vite
- Tailwind CSS
- Lucide React

### Backend

- Node.js
- Express.js
- TypeScript
- RESTful APIs

### Database

- MongoDB Atlas
- Mongoose ODM

### Additional Technologies

- HTML5 Game Embedding
- Sandboxed Iframes
- Browser Fullscreen API
- SEO & Structured Data
- JSON-LD
- Google Fonts

---

## 🏗️ Application Architecture

SMA Arcade follows a client-server architecture.

```text
                    SMA ARCADE
                         |
              React + TypeScript Frontend
                         |
          +--------------+--------------+
          |              |              |
       Home Portal    Game Stage    Admin Console
          |              |              |
          +--------------+--------------+
                         |
                    REST API
                         |
                Node.js + Express
                         |
          +--------------+--------------+
          |              |              |
      Game APIs     Category APIs    Ad APIs
          |              |              |
          +--------------+--------------+
                         |
                   Mongoose ODM
                         |
                   MongoDB Atlas
```

### Main Application Modules

| Module      | Responsibility                                    |
| ----------- | ------------------------------------------------- |
| PortalView  | Game discovery, search, categories and game cards |
| GameStage   | Game embedding, fullscreen and game controls      |
| Navbar      | Navigation and category selection                 |
| AdminPanel  | Administrative content management                 |
| AsideAds    | Advertisement rendering and tracking              |
| Express API | Backend routes and business logic                 |
| MongoDB     | Persistent application data                       |

---

## 🗃️ Database Structure

The application uses Mongoose schemas to organize its data.

### Game

Stores gaming catalog information, including:

- Title
- Slug
- Category reference
- Description
- Source type
- Built-in game key or embed URL
- Thumbnail URL
- Controls information
- Featured status
- Active status
- Play count
- SEO keywords
- Timestamps

### Category

Stores:

- Category name
- Unique slug
- Description
- Sort order

### Advertisement

Stores:

- Advertisement title
- Sponsor name
- Advertisement format
- Media URL
- Custom HTML snippet
- Destination URL
- CTA label
- Placement priority
- Active status
- Impression count
- Click count

### Admin Configuration

Stores the administrator credential configuration used by the authentication system.

---

## 🔄 Database Initialization & Persistence

SMA Arcade uses MongoDB Atlas as its primary production database.

The application supports two operating modes:

**1. MongoDB Mode**

- Connects using the MongoDB connection string.
- Reads the actual database catalog.
- Persists administrative changes.
- Preserves existing game records.
- Does not automatically populate demo games.

**2. Local Development Fallback**

- Uses a server-side persistent JSON store when MongoDB is not configured.
- Intended for local development.
- Production deployment requires MongoDB.

The automatic game-seeding mechanism has been removed so that the game catalog is controlled through database records and the Admin Console.

---

## 🔐 Authentication & Security Design

Administrator authentication is handled by the backend.

Security measures include:

- Server-side password verification.
- Cryptographic password hashing.
- HMAC-signed bearer authentication tokens.
- Protected admin routes.
- Rate-limited login operations.
- URL protocol validation.
- Sandboxed third-party game embeds.
- Isolated advertisement HTML execution.

Sensitive credentials must never be exposed in frontend environment variables or committed to the repository.

---

## ⚙️ Installation & Setup

### Prerequisites

Make sure you have installed:

- Node.js (LTS recommended)
- npm
- MongoDB Atlas account
- Git

### 1. Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
```

```bash
cd sma-arcade
```

### 2. Install Dependencies

```bash
npm install
```

If your repository uses separate frontend and backend package directories, install dependencies in the respective application directories according to their package.json files.

### 3. Configure Environment Variables

Configure the backend environment variables.

```env
PORT=5000

MONGODB_URI=your_mongodb_atlas_connection_string

ADMIN_PASSCODE=your_secure_admin_passcode
```

**Environment variables:**

| Variable       | Purpose                                    |
| -------------- | ------------------------------------------ |
| PORT           | Backend server port                        |
| MONGODB_URI    | MongoDB Atlas connection                   |
| ADMIN_PASSCODE | Optional configured administrator passcode |

Keep actual credentials private. Never commit `.env` files.

### 4. Start the Application

Run the development commands defined in the project's package.json files.

For a standard Vite frontend:

```bash
npm run dev
```

For the Express backend, use its configured development script.

### 5. Production Build

Build the frontend using:

```bash
npm run build
```

Start the backend using its configured production start script.

Make sure MongoDB Atlas is accessible from the production environment before deployment.

---

## 🌍 Deployment

The application can be deployed using platforms that support Node.js applications and frontend static assets.

Deployment considerations:

- Configure MongoDB Atlas network access.
- Add production environment variables.
- Ensure the backend is configured for production.
- Configure frontend-to-backend API routing.
- Use HTTPS.
- Verify admin authentication.
- Test game embed permissions.
- Verify database persistence after deployment.

---

## 📈 Future Improvements

Potential areas for future development:

- Advanced gaming analytics.
- Game ratings and reviews.
- Personalized game recommendations.
- Advanced advertisement analytics.
- Additional game integrations.
- Performance monitoring.
- Expanded mobile gaming experience.

---

## 👨‍💻 Developer

**Syed Muneeb**

Full Stack Developer | MERN Stack | Java & Spring Boot

**Organization:** SMA Technology

- Portfolio: https://syedmuneeb.tech
- GitHub: https://github.com/SyedMuneeb40
- LinkedIn: https://linkedin.com/in/syed-muneeb-dev

---

## 📄 License

Add your chosen open-source license before publishing this repository. Third-party embedded games and advertising materials remain subject to their respective owners' licensing and usage terms.

---

**SMA Arcade — Discover. Play. Enjoy.** 🎮

Built with React, Node.js, Express, and MongoDB.
