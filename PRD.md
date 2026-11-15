# Product Requirements Document (PRD)
## Emergency Home Services Auto-Dispatch System

---

### 1. Document Control & Overview
- **Project Name**: Emergency Home Services Auto-Dispatch System (ResQDispatch)
- **Collaborating Organization**: Unified Mentor
- **Industry Reference**: Urban Company
- **Version**: 1.0.0
- **Status**: Production-Ready / Feature Complete

---

### 2. Context & Problem Statement
With increasing demand for on-demand home repair, customers expect urgent, dependable support for mission-critical breakdowns:
- **Plumbing**: Burst pipes, sudden bathroom flooding, main shutoff leaks.
- **Electrical**: Short circuits, sparking breaker boxes, full power outages.
- **AC & HVAC**: Compressor failures in extreme heat, refrigerant leaks.
- **Home Appliances**: Broken refrigerators, smoking washing machines.

#### Traditional Dispatch Shortcomings:
1. **Manual Telephone Coordination**: Dispatch operators manually phone technicians one by one, leading to 30–60 minute coordination delays.
2. **Zero Real-Time Location Visibility**: Dispatches are made based on guesswork or static home addresses rather than live vehicle/technician GPS.
3. **Inefficient Routing & Idle Time**: Technicians cross paths or travel unnecessarily long distances, depressing workforce utilization.
4. **Severe Customer Anxiety**: Lack of real-time tracking, accurate ETAs, or progress indicators causes cancellations and poor retention.

---

### 3. Primary & Secondary Objectives
#### Primary Objectives:
- **Instant Auto-Dispatch**: Automatically identify, reserve, and dispatch the closest verified technician within 30 seconds of request creation.
- **Substantial Response Time Reduction**: Reduce end-to-end emergency response times by 70–85% compared to manual phone dispatch.
- **Optimized Urban Routing**: Calculate driving routes with city road tortuosity factors to ensure accurate ETAs.
- **Customer Peace of Mind**: Provide an interactive live GPS map showing technician movement and real-time status transitions.

#### Secondary Objectives:
- **Operational Performance Tracking**: Measure individual technician acceptance speed, arrival time, and job completion duration.
- **Workforce Availability Management**: Real-time tracking of online, busy, and offline personnel.
- **Executive Analytics Dashboard**: Provide live KPIs including dispatch accuracy, technician utilization rates, and customer satisfaction scores.

---

### 4. Scope of the Project
#### In Scope (Phase 1 Deliverables):
- **User Authentication & Role-Based Access Control**: Secure JWT sessions for Customer, Technician, and Operations Admin.
- **Emergency Service Request Module**: Multi-category breakdown selection, GPS location detection, manual coordinate override, urgency tagging, and photo upload.
- **Algorithmic Auto-Dispatch Engine**:
  - Radius-based geographic filtering (default 15 km).
  - Haversine and road-curvature driving distance estimation.
  - Shortest-ETA selection algorithm.
  - Atomic two-phase reservation locking preventing double bookings.
  - Background timeout worker automatically reassigning requests unaccepted within 30 seconds.
- **Live Tracking & Status Lifecycle**:
  - Bi-directional WebSockets (`request:updated`, `technician:location`, `job:assigned`, `job:timeout`).
  - 5-stage lifecycle: `Assigned` -> `Accepted` -> `On the Way` -> `In Progress` -> `Completed`.
  - Dynamic ETA countdown and Leaflet route polyline.
- **Dedicated Service History & Review Module**: Full audit trail of past jobs, response metrics, and 5-star customer review submission.
- **Technician Dispatch Console**: Online/Offline availability toggle, real-time incoming job alert toasts, 30s acceptance countdown, step-by-step progress buttons, and live device GPS broadcasting.
- **Admin Command Center**:
  - Live radar map displaying all active technicians (color-coded by state) and pending emergency jobs.
  - Manual override reassignment modal.
  - Technician workforce roster with one-click approval toggles.
  - Executive KPI analytics and category distribution charts.
- **Unified Profile Management**: Universal profile viewer and editor for contact details, address, trade capabilities, and password security.

#### Out of Scope (Phase 1):
- Integrated payment gateways (Cash/direct settlement assumed for emergency MVP).
- Predictive AI demand forecasting based on historical weather/macro trends.
- Native mobile app binaries (iOS/Android) — responsive PWA-ready web platform provided.

---

### 5. User Roles & Personas
| Role | User Persona | Primary Needs & Permissions |
| :--- | :--- | :--- |
| **Customer** | Homeowner / Tenant facing an urgent utility malfunction | Raise request in < 60 seconds, view live technician location, receive accurate ETA, rate service after completion. |
| **Technician** | Certified field specialist (Plumber, Electrician, HVAC tech) | Toggle availability online when on shift, receive instant dispatch notifications, accept with 1 click, navigate to customer, update job status. |
| **Admin** | Operations Manager / Dispatch Coordinator | View live operational map, manage technician approvals, override dispatches, audit completion times, analyze response time reduction KPIs. |

---

### 6. Technical Architecture & Data Models
```mermaid
flowchart TD
    Customer["Customer App"] -->|1. Emergency Request with GPS & Image| API["Express.js REST API"]
    API -->|2. Geo-Spatial Query| Mongo["MongoDB (2dsphere Index)"]
    API -->|3. Calculate Shortest ETA| DispatchEngine["Auto-Dispatch Engine"]
    DispatchEngine -->|4. Atomic Lock & Assign| TechDoc["Technician Document"]
    API -->|5. Real-Time Push| Socket["Socket.IO Server"]
    Socket -->|job:assigned| TechApp["Technician Console"]
    Socket -->|technician:location| Customer
    Socket -->|admin:request:new| AdminApp["Admin Command Center"]
    
    Worker["Assignment Timeout Worker"] -->|Check 30s Deadlines| API
    Worker -->|Reassign if unaccepted| DispatchEngine
```

---

### 7. Key Performance Indicators (Platform Success)

The system measures 5 core operational benchmarks to evaluate dispatch performance and customer retention:

| KPI Metric | Target Baseline | Platform Target / Actual | Method of Calculation |
| :--- | :--- | :--- | :--- |
| **Average Response Time Reduction** | ~40 mins (Manual phone coordination) | **> 75% – 85% Reduction** (Sub-minute dispatch) | `((Baseline_Sec - Avg_Response_Sec) / Baseline_Sec) * 100` |
| **Technician Utilization Rate** | 35% – 45% (Idle travel & misallocation) | **65% – 85% Active Engagement** | `(Busy_Technicians / Total_Approved_Technicians) * 100` |
| **Job Completion Rate** | 70% – 80% (Frequent phone drop-offs) | **> 90% – 95% Completed** | `(Completed_Jobs / Total_Emergency_Requests) * 100` |
| **Customer Satisfaction Score** | 3.5 – 3.8 / 5.0 (Anxiety over delays) | **>= 4.8 / 5.0 Stars** | Aggregate verified customer ratings submitted post-completion |
| **Dispatch Accuracy** | ~80% (Wrong specialist sent manually) | **> 98.4% Match Accuracy** | Proportion of dispatches fulfilled by nearest qualified specialist without dispute or cancellation |

---

### 8. Assumptions & Constraints

#### Assumptions:
1. **Technician GPS Persistence**: Technicians maintain continuous GPS location permissions enabled and devices charged while flagged "Available".
2. **Accurate Customer Location**: Customers provide high-accuracy HTML5 GPS coordinates, manual map coordinates, or valid physical addresses.
3. **Internet Connectivity**: Standard 4G/5G mobile internet connectivity is accessible to customers and field technicians across all service coverage areas.

#### Constraints:
1. **Technical - Map API Accuracy**: OpenStreetMap / Leaflet tile precision, reverse geocoding limits, and regional map network data availability.
2. **Technical - Real-Time Tracking Infrastructure**: Bi-directional WebSockets require resilient network state handling, automatic heartbeat reconnects, and room-based payload isolation.
3. **Operational - Technician Availability Variability**: Spikes in emergency requests during monsoon seasons or heatwaves can temporarily exceed active specialist capacity.
4. **Operational - Traffic & Weather Dynamics**: Real-world transit conditions and road construction introduce driving latency despite optimal geographic routing.
5. **Budget - API Usage Costs**: Scalable volume of map tiles and transactional SMS gateways necessitates efficient caching and event debounce logic.

---

### 9. Deliverables

1. **Functional Web Application**:
   - Customer Emergency Request Portal with instant category picking, HTML5 GPS detection, urgency tagging, and photo uploads.
   - Live Tracking Map with bi-directional WebSockets, 5-stage visual progress stepper, dynamic ETA counter, and technician telephone contact.
   - Dedicated Service History & 5-Star Review submission archive.
   - Responsive Technician Dispatch Console with audio/visual dispatch alerts, 30s countdown, and status actions (*Accept* $\rightarrow$ *On the Way* $\rightarrow$ *In Progress* $\rightarrow$ *Complete*).
   - Profile management interface for credentials, phone, trade skills, and security.
2. **Admin Monitoring Dashboard**:
   - Live Geographic Radar Map tracking technicians and active emergency requests.
   - Workforce Management with one-click approval toggles and new specialist registration.
   - Emergency Requests Queue with manual dispatch override.
   - Dedicated System Dispatch Logs & Real-Time Audit Trail.
   - Executive Analytics & Platform Success KPI reporting suite.
3. **PRD & Documentation**: Comprehensive Product Requirements Document (`PRD.md`) and Architectural Reference (`README.md`).
4. **Deployment-Ready Configurations**:
   - Cloud deployment blueprint (`render.yaml`) for backend API and WebSockets.
   - Static client SPA routing configuration (`vercel.json`) for frontend React 19 app.

---

### 10. Expected Impact

1. **Faster Emergency Response**: Sub-minute automated matching eliminates 30-45 minute manual telephone delays during critical home failures.
2. **Improved Operational Efficiency**: Algorithmic nearest-specialist routing eliminates manual call center overhead and minimizes cross-town travel.
3. **Better Technician Allocation**: Workloads are distributed dynamically based on proximity and real-time availability, avoiding burnout and idle hours.
4. **Increased Customer Trust**: Live GPS tracking, transparent ETA countdowns, and verified technician profiles alleviate homeowner anxiety.
5. **Higher Service Reliability**: Automated 30-second background timeout reassignment ensures no emergency request is ever dropped or neglected.

---

### 11. End-to-End User Flows

#### A. Customer Flow:
`Login` $\rightarrow$ `Raise Emergency Request` $\rightarrow$ `System Auto-Assigns Technician` $\rightarrow$ `Track Live Location` $\rightarrow$ `Service Completion` $\rightarrow$ `Feedback & Rating`

#### B. Technician Flow:
`Login` $\rightarrow$ `Set Availability (Online/Offline)` $\rightarrow$ `Receive Job Notification` $\rightarrow$ `Accept Job` $\rightarrow$ `Navigate to Customer ("On the Way")` $\rightarrow$ `Update Status ("In Progress")` $\rightarrow$ `Complete Job`

#### C. Admin Flow:
`Login` $\rightarrow$ `Monitor Live Dashboard` $\rightarrow$ `Track Technician Locations` $\rightarrow$ `View System Dispatch Logs & Audit Trail` $\rightarrow$ `View Reports & KPIs` $\rightarrow$ `Manage Workforce & Overrides`

---

### 12. Data Requirements & Schemas

- **Customer Data**: User ID, Full Name, Contact Details (Phone/Email), Service Address, Geolocation Coordinates `[longitude, latitude]`, Service History.
- **Technician Data**: Technician ID, Skill Categories (`plumbing`, `electrical`, `ac_repair`, `appliance_repair`), Current Location (GeoJSON Point `[lng, lat]`), Availability Status (`available`, `busy`, `offline`), Job History, Ratings & Review counts.
- **Service Request Data**: Request ID, Customer ID, Service Category, Assigned Technician ID, Status Lifecycle, Image Attachment URL, Response Duration (seconds), Work Completion Duration (minutes), Customer Feedback & 5-Star Rating.
- **System Logs**: Event Type (`ASSIGNMENT`, `ACCEPTANCE`, `STATUS_CHANGE`, `TIMEOUT_REASSIGNMENT`, `COMPLETION`, `CANCELLATION`, `FEEDBACK_SUBMITTED`), Timestamp, Request ID, Technician ID, Customer ID, Latency metrics, Context Notes.

