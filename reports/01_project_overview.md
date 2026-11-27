# JeevDhara — Every Drop Carries Life
## Comprehensive Project Documentation & Architecture Specification

---

## 1. Executive Summary

**JeevDhara** (formerly Jeevan 2.0) is an emergency blood donation and hospital coordination platform designed to bridge the critical time gap between blood demand and supply during medical emergencies. Official tagline: **"Every Drop Carries Life."**

By combining real-time geospatial matching, preliminary donor eligibility evaluation, multi-tier user role management, and an interactive live map, JeevDhara connects:
- **Individual Donors**: Willing citizens who can indicate live availability, track health checkups, and receive hyper-local emergency notifications.
- **Hospitals**: Medical centers requiring urgent blood units for surgeries and trauma cases.
- **Blood Banks**: Storage and testing facilities that monitor and update blood component inventory in real time.
- **Administrators**: System coordinators overseeing platform health, requests, entities, and logs.

---

## 2. Technology Stack & Architecture

### High-Level Architecture Diagram
```
                       +---------------------------------------+
                       |           Browser Client              |
                       |       React 19 + Vite + Tailwind      |
                       +-------------------+-------------------+
                                           |
                                [HTTPS / JSON REST API]
                                [Bearer Token: Firebase ID Token]
                                           |
                                           v
                       +---------------------------------------+
                       |           FastAPI Backend             |
                       |          (Uvicorn on Port 8000)       |
                       +-----+---------------------------+-----+
                             |                           |
             [Public Key / ID Token]                     | [Motor Async PyMongo]
                             v                           v
              +----------------------------+   +-----------------------------+
              |     Google / Firebase      |   |        MongoDB Atlas        |
              | Identity Toolkit & Auth    |   |     Cluster 'JeevanDB'      |
              |  Project: 'jeevan-2'       |   |  Collections: users, reqs,  |
              |                            |   |        notifications        |
              +----------------------------+   +-----------------------------+
                             |
             [OpenStreetMap / Geocoding]
                             v
              +----------------------------+
              |   OSM Nominatim API        |
              |  Coordinates & Proximity   |
              +----------------------------+
```

### Stack Breakdown

#### Frontend (`/frontend`)
- **Framework & Core**: React 19, Vite 8
- **Styling**: Tailwind CSS v4, PostCSS, Autoprefixer
- **State & Context**: React Context API (`AuthContext`)
- **Routing**: React Router v7 (`react-router-dom`)
- **Icons**: Lucide React
- **Mapping & Visualization**: Leaflet 1.9.4, Leaflet.markercluster, Leaflet.heat, OpenStreetMap Standard Tiles (with dynamic dark-mode styling)
- **Authentication**: Firebase Web SDK v12 (`signInWithEmailAndPassword`, `signInWithPopup`, `GoogleAuthProvider`)
- **HTTP Client**: Axios with automatic Bearer token injection interceptors

#### Backend (`/backend`)
- **Framework**: FastAPI (Python 3.12, ASGI architecture)
- **Server**: Uvicorn with reloader process
- **Database Driver**: Motor 3.7 (async wrapper over PyMongo 4.19)
- **Validation & Serialization**: Pydantic v2 & Pydantic-Settings
- **Authentication & Security**: Google OAuth2 (`google.oauth2.id_token`) & Firebase Admin SDK
- **DNS & Networking**: `dnspython` with resilient public DNS fallback (`8.8.8.8`, `1.1.1.1`)
- **Geocoding**: OpenStreetMap Nominatim REST API

#### Data & Infrastructure
- **Database**: MongoDB Atlas Replica Set (Database: `jeevan`)
- **Hosting & Containerization**: Dockerfile configured for container runtime (e.g., Railway / Cloud Run)

---

## 3. Core Functional Modules

### 3.1. Authentication & Role-Based Access Control (RBAC)
The platform supports four distinct user roles:
1. `donor`: Individual voluntary donors.
2. `hospital`: Accredited hospital entities issuing requests and managing transfusion departments.
3. `bloodbank`: Regional blood centers tracking blood unit inventories.
4. `admin`: System overseers with full KPI dashboards and entity control.

**Workflow**:
1. Users authenticate through Firebase Web Auth (Email/Password or Google Popup).
2. The frontend retrieves a cryptographically signed Firebase ID token.
3. The backend validates the ID token against Google's public certificates.
4. The MongoDB `users` collection links the Firebase `uid` with a rich application profile.

### 3.2. Live Geospatial Donor Map (`/components/LiveDonorMap.jsx`)
- Visualizes donors, hospitals, and blood banks across Indian metropolitan and regional centers.
- Features three distinct visualization layers:
  - **Radar Mode**: Live pulsating radar scan showing proximity rings.
  - **Cluster Mode**: High-density grouping powered by MarkerCluster.
  - **Heatmap Mode**: Intensity-based thermal map indicating donor availability density.
- **Privacy Jitter**: Automatically applies subtle coordinate randomization ($\pm 0.01^\circ$) to donor coordinates on public feeds to safeguard residential donor privacy.

### 3.3. Emergency Blood Request & AI Matching Engine
When a hospital or requester creates a request:
1. The address is geocoded to latitude and longitude via the Geocoding service.
2. The matching algorithm evaluates all donors within a 50 km radius.
3. Donors are filtered by ABO/Rh blood compatibility:
   - $O^-$ is universal donor; $AB^+$ is universal recipient.
4. An AI/ML score is computed based on distance decay, donor availability, and recency of last donation.
5. Automated in-app notifications and SMS simulation logs are triggered for top matches.

### 3.4. Donor Self-Service & Health Screening
- **Availability Toggle**: Instant single-click patch endpoint allowing donors to turn on/off active status.
- **Health Checkup Log**: Records weight, hemoglobin, recent illness, tattoos, medication, and calculates a preliminary deferral/eligibility status (`Eligible`, `Temporarily Deferred`, `Needs Medical Review`).

### 3.5. Blood Bank Inventory Tracking
- Dedicated inventory dashboard allowing blood banks and hospitals to track real-time unit counts across all 8 blood groups (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`).

---

## 4. Database Schema Specification

### 4.1. `users` Collection
Stores user profiles for all four roles. Key attributes:
- `firebaseUid` *(String)*: Unique external identity key.
- `email` *(String)*: Contact email.
- `role` *(String)*: `'donor' | 'hospital' | 'bloodbank' | 'admin'`.
- `name` *(String)*: Individual name or facility contact.
- `phone` *(String)*: 10-digit mobile number.
- `location` *(String)*: City/Address text.
- `coordinates` *(Object)*: `{"lat": Float, "lng": Float}`.
- `bloodGroup` *(String, optional)*: Donor blood group.
- `isAvailable` *(Boolean)*: Live availability flag.
- `availableUnits` *(Object, optional)*: Blood unit stock map (e.g. `{"A+": 12, "O+": 20}`).
- `preliminaryStatus` *(String)*: Health status (`"Eligible" | "Temporarily Deferred"`).
- `healthCheckupHistory` *(Array)*: Chronological health check entries.
- `createdAt`, `updatedAt` *(DateTime)*: Timestamps.

### 4.2. `requests` Collection
Stores urgent and scheduled blood requests:
- `requesterId` *(String)*: User ID of requesting entity.
- `patientName` *(String)*: Patient name.
- `bloodGroup` *(String)*: Requested blood group.
- `unitsRequired` *(Integer)*: Quantity in units.
- `hospitalAddress` *(String)*: Destination hospital address.
- `urgency` *(String)*: `'Low' | 'Medium' | 'High' | 'Critical'`.
- `status` *(String)*: `'pending' | 'fulfilled' | 'cancelled'`.
- `coordinates` *(Object)*: Geocoded hospital latitude and longitude.
- `createdAt`, `updatedAt` *(DateTime)*: Timestamps.

### 4.3. `notifications` Collection
Stores notifications and dispatch alerts:
- `userId` *(String)*: Target donor or entity ID.
- `requestId` *(String)*: Associated request ID.
- `type` *(String)*: e.g. `'emergency_request'`.
- `title` *(String)*: Header text.
- `message` *(String)*: Descriptive message.
- `data` *(Object)*: Match metadata (`distanceKm`, `aiMatchScore`, `hospitalAddress`).
- `isRead` *(Boolean)*: Read receipt status.
- `responseStatus` *(String)*: `'pending' | 'accepted' | 'declined'`.
- `createdAt` *(DateTime)*: Timestamps.

---

## 5. API Endpoint Directory

All endpoints are hosted with prefix `/api` on `http://127.0.0.1:8000`:

| Method | Path | Auth Required | Purpose |
|---|---|---|---|
| `GET` | `/` | No | Root welcome greeting |
| `GET` | `/api/health` | No | System health check (DB connectivity & Auth status) |
| `POST` | `/api/auth/register` | Yes | Register new user linked to Firebase UID |
| `GET` | `/api/auth/profile` | Yes | Fetch authenticated user profile |
| `PUT` | `/api/users/profile` | Yes | Update user details & geocode location |
| `POST` | `/api/users/health-checkup` | Yes | Submit health screening data |
| `PUT` | `/api/users/bloodbank-inventory`| Yes | Update hospital/blood bank blood stock |
| `GET` | `/api/donors/live` | No | Public anonymized donor & institution list for map |
| `PATCH`| `/api/donors/availability` | Yes | Toggle donor available status |
| `POST` | `/api/requests/create` | Yes | Submit emergency blood request & notify matches |
| `POST` | `/api/requests/match` | No | Public proximity matching preview |
| `GET` | `/api/requests/active` | No | Fetch active pending blood requests |
| `GET` | `/api/requests/my-requests` | Yes | Fetch requester's historical requests |
| `GET` | `/api/requests/donor-notifications`| Yes | Fetch donor emergency notifications |
| `POST` | `/api/requests/respond-notification`| Yes | Accept or decline emergency blood alert |
| `GET` | `/api/requests/sms-simulation` | No | Inspect simulated outbound SMS dispatch logs |
| `GET` | `/api/admin/summary` | Admin | High-level statistics KPI counters |
| `GET` | `/api/admin/entities` | Admin | Filter and inspect users by role |
| `GET` | `/api/admin/requests` | Admin | Inspect all platform blood requests |

---

## 6. How to Run the Project Locally

### Prerequisites
- Node.js (v18+) and npm
- Python 3.12+
- Active internet connection for MongoDB Atlas & Firebase Auth

### 1. Backend Startup
```powershell
cd backend
# Create/activate virtual environment
python -m venv venv
.\venv\Scripts\Activate.ps1

# Install requirements
pip install -r requirements.txt

# Start backend server
python -m uvicorn app.main:app --reload --port 8000
```
Backend will be live at `http://127.0.0.1:8000` (interactive API documentation available at `http://127.0.0.1:8000/docs`).

### 2. Frontend Startup
```powershell
cd frontend
# Install dependencies
npm install

# Start Vite development server
npm run dev
```
Frontend will be live at `http://localhost:5173/`.

