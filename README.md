# 🌍 Wanderlust — Connect, Travel & Stays
> **Wanderlust** is a full-stack vacation rental and accommodation marketplace inspired by Airbnb. Built using **Node.js, Express.js, MongoDB, and EJS (MVC)**, it provides end-to-end property discovery, booking, online payments, interactive maps, host verification, administration tools, and an AI travel assistant powered by **Google Gemini**.

🔗 **Live Deployment:** https://wanderlust-connect-travel-stays.onrender.com/listings

---

## 📑 Table of Contents

* [🌟 Project Overview](#-project-overview)
* [✨ Key Features](#-key-features)

  * [🏡 Listing & Catalog Management](#-listing--catalog-management)
  * [🗺️ Mapbox Integration](#️-mapbox-integration)
  * [💳 Booking & Payments](#-booking--payments)
  * [🤖 WanderBot AI Assistant](#-wanderbot-ai-assistant)
  * [🛡️ Authentication & Host Verification](#️-authentication--host-verification)
  * [⚡ Admin Command Center](#-admin-command-center)
  * [⭐ Reviews & Testimonials](#-reviews--testimonials)
  * [🌓 UI/UX & Dark Mode](#-uiux--dark-mode)
  * [🛠️ Tech Stack](#️-tech-stack)
  * [🏗️ System Architecture](#️-system-architecture)
  * [🗄️ Database Schema](#️-database-schema)
  * [📂 Project Structure](#-project-structure)
  * [🚀 Installation & Local Setup](#-installation--local-setup)
  * [🔐 Environment Variables](#-environment-variables)
  * [🌱 Database Seeding](#-database-seeding)
  * [🔒 Security](#-security)

---

# 🌟 Project Overview

Wanderlust is a production-oriented travel marketplace where users can discover accommodation, view property details, interact with maps, make reservations, and complete online payments.

Hosts can create and manage properties after completing an identity verification process, while administrators can moderate users, listings, host applications, and promotional content.

### 🎯 Core Value Proposition

* 🏡 **Vacation Rental Marketplace**
* 🔎 **Search & Category-Based Discovery**
* 🗺️ **Interactive Mapbox Maps**
* 💳 **Razorpay Online Payments**
* 📅 **Multi-Night Booking System**
* 🧾 **Booking & Receipt Management**
* 🛡️ **Host KYC Verification**
* 👨‍💼 **Role-Based Access Control**
* ⚡ **Admin Command Center**
* 🤖 **Gemini-Powered AI Travel Assistant**
* ☁️ **Cloudinary Media Storage**
* 🌓 **Responsive Dark/Light UI**

---

# ✨ Key Features

## 🏡 Listing & Catalog Management

* Full CRUD functionality for property listings
* Ownership-based authorization
* 11 curated listing categories
* Search by title, location, and country
* Category-based filtering
* Dynamic price calculation
* Optional **18% GST** calculation
* Multiple image uploads
* Cloudinary-based image storage
* Responsive listing details pages

### Available Categories

* 🔥 Trending
* 🛏️ Rooms
* 🏙️ Iconic Cities
* 🏔️ Mountains
* 🏰 Castles
* 🏊 Amazing Pools
* ⛺ Camping
* 🌾 Farms
* ❄️ Arctic
* 🛖 Domes
* ⛵ Boats

---

## 🗺️ Mapbox Integration

Wanderlust integrates **Mapbox** for location-based property discovery.

### Features

* Forward geocoding
* Address → GeoJSON coordinates
* Interactive Mapbox GL JS maps
* Custom property markers
* Zoom and pan controls
* Interactive property popups
* Direct navigation to listings

### Workflow

```text
Property Address
       ↓
Mapbox Geocoding API
       ↓
Longitude + Latitude
       ↓
GeoJSON Location
       ↓
MongoDB
       ↓
Interactive Mapbox Map
```

---

## 💳 Booking & Payments

Wanderlust includes an end-to-end reservation and payment workflow using **Razorpay**.

### Booking Features

* Check-in and check-out date selection
* Automatic night calculation
* Dynamic total pricing
* GST calculation
* Booking conflict prevention
* Razorpay order generation
* Secure payment verification
* Booking confirmation
* Booking cancellation
* Guest booking dashboard
* Host booking dashboard
* Revenue tracking

### Payment Security

Payments are verified on the server using:

```text
Razorpay Order
      ↓
Payment
      ↓
Payment Signature
      ↓
HMAC-SHA256 Verification
      ↓
Payment Valid?
   ↙       ↘
 YES       NO
 ↓          ↓
Booking    Reject
Confirmed  Payment
```

---

## 🤖 WanderBot AI Assistant

**WanderBot** is an AI-powered travel assistant integrated into the application using **Google Gemini**.

### Features

* Natural-language travel assistance
* Travel-related recommendations
* Embedded chat widget
* Concise responses
* Emoji-based responses
* Gemini API integration
* Offline fallback engine

### Fallback Architecture

```text
User Question
      ↓
WanderBot
      ↓
Gemini API
   ↙       ↘
Success    Failure
  ↓          ↓
Gemini    Offline
Response  Knowledge
             ↓
          Response
```

This allows the application to continue providing basic assistance even when the Gemini API is unavailable or its quota is exhausted.

---

## 🛡️ Authentication & Host Verification

Wanderlust implements role-based access control with multiple user types.

### Guest

Users can:

* Browse listings
* Search properties
* Book stays
* Make payments
* Write reviews
* Submit testimonials
* View booking history

### Host

Hosts can:

* Create listings
* Edit listings
* Delete listings
* View incoming bookings
* Track revenue
* Manage their properties

Hosts are enabled through a verification workflow.

### KYC Verification

Applicants can submit:

* Aadhaar
* PAN
* Passport
* Selfie with ID
* Property ownership/utility documents

The administrator can review applications and assign:

* 🟡 Under Review
* 🟢 Approved
* 🔴 Rejected

---

# ⚡ Admin Command Center

Administrators have platform-wide management capabilities.

### 📊 Dashboard Analytics

The admin dashboard provides information such as:

* Total users
* Active listings
* Pending host applications
* Total bookings
* Platform activity

### 👥 User Management

Admins can:

* View users
* Change administrative privileges
* Verify hosts
* Ban users
* Unban users
* Add ban reasons

### 🏡 Listing Governance

Admins can:

* Review listings
* Moderate content
* Override listing status
* Manage platform-wide listings

### 🎬 Promotional Banner Management

Admins can:

* Upload promotional images
* Upload promotional videos
* Create banners
* Edit banners
* Publish promotional content

---

# ⭐ Reviews & Testimonials

## Listing Reviews

Users can:

* Rate properties from 1–5 stars
* Write comments
* View reviews
* Delete their own reviews

Administrators can moderate reviews when necessary.

## Platform Testimonials

Users can also submit testimonials describing their experience with Wanderlust.

---

# 🌓 UI/UX & Dark Mode

The application provides a responsive interface built with:

* Bootstrap 5
* Custom CSS
* EJS
* Responsive layouts
* Reusable partials
* Flash notifications

### Theme System

Users can switch between:

* ☀️ Light Mode
* 🌙 Dark Mode

The selected theme is stored using browser `localStorage`.

---

# 🛠️ Tech Stack

| Category          | Technology              | Purpose                 |
| ----------------- | ----------------------- | ----------------------- |
| Runtime           | Node.js 22.x            | Backend runtime         |
| Framework         | Express.js 5.x          | Web framework           |
| Database          | MongoDB Atlas           | Cloud database          |
| ODM               | Mongoose 8.x            | MongoDB object modeling |
| Templates         | EJS + EJS-Mate          | Server-side rendering   |
| Authentication    | Passport.js             | User authentication     |
| Password Security | Passport-Local-Mongoose | Password hashing        |
| Sessions          | Connect-Mongo           | Persistent sessions     |
| Validation        | Joi                     | Server-side validation  |
| Maps              | Mapbox GL JS            | Interactive maps        |
| Geocoding         | Mapbox API              | Address geocoding       |
| File Uploads      | Multer                  | Multipart uploads       |
| Media Storage     | Cloudinary              | Image/video storage     |
| Payments          | Razorpay                | Online payments         |
| AI                | Google Gemini           | AI travel assistant     |
| Frontend          | Bootstrap 5 + CSS       | Responsive UI           |
| Deployment        | Render                  | Application hosting     |
| Database Hosting  | MongoDB Atlas           | Managed database        |

---

# 🏗️ System Architecture

```mermaid
flowchart TD

    subgraph Client["Client Layer"]
        UI["EJS Views + Bootstrap UI"]
        Theme["Dark / Light Mode"]
        Chat["WanderBot AI"]
        Map["Mapbox GL JS"]
        Payment["Razorpay Checkout"]
    end

    subgraph Server["Application Server"]
        App["Express.js / Node.js"]
        Session["MongoDB Session Store"]
        Auth["Passport.js"]
        Middleware["Auth / RBAC / Validation"]
        Controller["MVC Controllers"]
    end

    subgraph Services["External Services"]
        DB[("MongoDB Atlas")]
        Cloud["Cloudinary"]
        Mapbox["Mapbox API"]
        Razorpay["Razorpay"]
        Gemini["Google Gemini"]
    end

    UI --> App
    Theme --> UI
    Chat --> App
    Map --> App
    Payment --> App

    App --> Session
    App --> Auth
    App --> Middleware
    Middleware --> Controller

    Controller --> DB
    Controller --> Cloud
    Controller --> Mapbox
    Controller --> Razorpay
    Controller --> Gemini
```

---

# 📂 Project Structure

```text
Wanderlust-Connect-Travel-Stays/
│
├── controllers/
│   ├── admin.js
│   ├── bookings.js
│   ├── chatbot.js
│   ├── hostApplication.js
│   ├── listings.js
│   ├── payment.js
│   ├── promoBanners.js
│   ├── reviews.js
│   ├── testimonials.js
│   └── user.js
│
├── models/
│   ├── booking.js
│   ├── hostApplication.js
│   ├── listing.js
│   ├── promoBanner.js
│   ├── review.js
│   ├── testimonial.js
│   └── user.js
│
├── routes/
│   ├── admin.js
│   ├── booking.js
│   ├── chatbot.js
│   ├── hostApplication.js
│   ├── listing.js
│   ├── payment.js
│   ├── promoBanner.js
│   ├── review.js
│   ├── testimonial.js
│   └── user.js
│
├── views/
│   ├── admin/
│   ├── bookings/
│   ├── host/
│   ├── includes/
│   ├── layouts/
│   ├── listings/
│   ├── promoBanners/
│   ├── testimonials/
│   ├── users/
│   └── error.ejs
│
├── public/
│   ├── css/
│   └── js/
│
├── init/
│   ├── data.js
│   ├── index.js
│   ├── seedAdmin.js
│   ├── changeAdminPassword.js
│   └── updateCategories.js
│
├── utils/
│   ├── ExpressError.js
│   └── wrapAsync.js
│
├── cloudConfig.js
├── middleware.js
├── schema.js
├── app.js
├── package.json
├── .env.example
└── .gitignore
```

---

# 🚀 Installation & Local Setup

## 1. Prerequisites

Install the following:

* [Node.js](https://nodejs.org/) `>= 18`
* Git
* MongoDB Atlas account

---

## 2. Clone the Repository

```bash
git clone https://github.com/DurgeshNandan1105/Wanderlust-Connect-Travel-Stays.git
```

```bash
cd Wanderlust-Connect-Travel-Stays
```

---

## 3. Install Dependencies

```bash
npm install
```

---

## 4. Configure Environment Variables

Create a `.env` file based on `.env.example`.

```bash
cp .env.example .env
```

Then add your credentials.

> ⚠️ **Never commit your ****`.env`**** file or API secrets to GitHub.**

---

## 5. Seed the Database

Seed the initial listings:

```bash
node init/index.js
```

Create an administrator account:

```bash
node init/seedAdmin.js
```

---

## 6. Start the Application

```bash
node app.js
```

Open:

```text
http://localhost:8080
```

---

# 🔒 Security

Wanderlust implements several security mechanisms.

### 🔐 Authentication

* Passport.js authentication
* Passport-Local-Mongoose
* PBKDF2 password hashing
* Cryptographic salts
* MongoDB-backed sessions

### 🛡️ Authorization

Custom middleware includes:

```text
isLoggedIn
isOwner
isReviewAuthor
isAdmin
isNotBanned
```

### 🧹 Data Validation

Joi validates user-submitted data before it reaches the database.

### 💳 Payment Integrity

Razorpay payments are verified using:

```text
HMAC-SHA256
```

This prevents unauthorized client-side manipulation of payment responses.

### 🍪 Session Security

HTTP-only cookies are used to reduce the risk of client-side session theft.

### ⚠️ Environment Security

Sensitive credentials are stored in environment variables and excluded from Git using `.gitignore`.

---

## Render

Create a new **Web Service** and connect the GitHub repository.

### Build Command

```bash
npm install
```

### Start Command

```bash
node app.js
```

Add the required environment variables to the Render dashboard.

Recommended production setting:

```env
NODE_ENV=production
```

After deployment, Render will automatically build and deploy the application whenever the configured GitHub branch is updated.

---

# 👨‍💻 Author

### Durgesh Nandan

**AI & Full-Stack Developer | CSE Student**

Built with ❤️ using:

**Node.js · Express.js · MongoDB · EJS · Mapbox · Cloudinary · Razorpay · Google Gemini**

---

## 🌍 Explore. Connect. Travel.

> **Wanderlust — Connect with hosts, discover amazing stays, and book unforgettable travel experiences.**

🔗 **Live Demo:**
https://wanderlust-connect-travel-stays.onrender.com/listings

🔗 **GitHub Repository:**
https://github.com/DurgeshNandan1105/Wanderlust-Connect-Travel-Stays
