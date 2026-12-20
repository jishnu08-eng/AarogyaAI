# 🩺 AarogyaAI – Your Health. Understood Better.

### AI-Powered Personal Healthcare and Wellness Platform

AarogyaAI is an AI-powered personal healthcare platform designed to make healthcare information more understandable, accessible, and user-friendly. It brings together medical report analysis, AI-assisted X-ray insights, interactive 3D human anatomy, personalized wellness planning, medication management, and healthcare discovery in one platform.

Our goal is to help individuals better understand their health, track their wellness journey, and make more informed healthcare decisions with the support of AI and professional medical guidance.

---

## 🌟 Key Features

### 1. 🔐 User Authentication
- Secure user login and authentication.
- Personalized user experience.
- Individual health profiles and medical information.
- User-specific health records and history.

### 2. 🧍 Interactive 3D Human Body Model
- Interactive 3D human anatomy visualization.
- Realistic, muscular and anatomically inspired human body model.
- Explore different body regions.
- Rotate, zoom and interact with the model.
- Understand different body areas through visual exploration.
- Integration with relevant health information and body-region observations.

### 3. 🧬 Functional Medicine Journey
A personalized wellness roadmap designed to help users understand and improve different aspects of their health.

Features include:
- Personalized health assessments.
- Lifestyle and wellness insights.
- Identification of areas that may need attention.
- Health goals and recommended lifestyle improvements.
- Daily and weekly wellness activities.
- Progress tracking.
- Integration of available health information and medical reports.

The aim is to encourage a more comprehensive approach to health by considering lifestyle, nutrition, sleep, physical activity and other relevant wellness factors.

### 4. 📄 AI-Powered Medical Report Analysis
- Upload and analyse medical reports.
- AI-assisted interpretation of medical information.
- Simplified explanations of medical terminology.
- Identification of values that may be outside the reference ranges provided in reports.
- Easy-to-understand report summaries.
- Support for understanding medical information without requiring advanced medical knowledge.

### 5. 🩻 X-ray Analysis
AI-assisted X-ray analysis to help users better understand medical images.

Features include:
- Upload X-ray images.
- Preview and explore uploaded images.
- AI-assisted observations of supported X-ray images.
- Identification of areas that may require further medical examination.
- Visual highlighting of observations where supported.
- Integration with the interactive 3D human body model.
- Save and access previous X-ray records and analysis results.

**Note:** AI-generated observations are experimental and are not a substitute for professional radiological interpretation or medical diagnosis.

### 6. 💊 Medication Management
A medication management system designed to help users keep track of their medicines.

Features include:
- Add and manage medications.
- View medication names, dosage and schedules.
- Organize medicines by scheduled time.
- Track medication status.
- View today's medication schedule directly from the Home Dashboard.
- Mark medications as taken.
- Access the complete medication schedule through the Health Toolkit.

### 7. 🗺️ Google Maps Healthcare Discovery
Find healthcare facilities and services through an integrated map experience.

Features include:
- Discover nearby healthcare providers.
- Find hospitals, clinics, laboratories and pharmacies.
- Search for healthcare facilities by location.
- View available provider information.
- Explore locations on an interactive map.
- Access directions through Google Maps.

### 8. 💬 AI-Assisted Symptom Checker
An interactive symptom information feature that helps users understand possible health concerns.

Features include:
- Enter symptoms in simple language.
- Receive AI-assisted health information.
- Understand possible explanations for symptoms.
- Get guidance on appropriate next steps.
- Encouragement to seek professional medical advice when necessary.

### 9. 📊 Medical History and Health Tracking
A centralized place to organize personal health information.

Features include:
- Access personal medical history.
- Maintain health-related information.
- Review available medical records.
- Track wellness progress.
- Access relevant health information in one place.

### 10. 🎓 Judge Demo Access
A dedicated demonstration experience for hackathon judges.

Features include:
- Demo login access when configured.
- Preloaded fictional patient information.
- Sample medical reports and health records.
- Demonstration of the application's major features.
- Explore the platform without using real patient information.

All demonstration records are fictional and must not be treated as real medical records.

---

## 🎨 User Experience and Interface

AarogyaAI is designed with accessibility and simplicity in mind.

The interface focuses on:
- Clean and modern design.
- Simple language instead of complicated medical terminology.
- Easy-to-understand navigation.
- Clear visual representations of health information.
- Interactive cards and dashboards.
- Accessible layouts for users with different levels of technical knowledge.

The goal is to make healthcare technology easier for everyone to use.

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend application development |
| TypeScript | Type-safe application development |
| Tailwind CSS | Responsive styling and UI design |
| Gemini API | AI-powered health information and analysis |
| Supabase | Backend services, authentication and database |

Additional integrations may be used for interactive 3D visualization, maps, medical image handling and data visualization.

---

## 🏗️ Application Modules

AarogyaAI brings multiple healthcare capabilities together:

1. Home Dashboard
2. Interactive 3D Human Body
3. Functional Medicine Journey
4. Medical Report Analysis
5. X-ray Analysis
6. Health Toolkit and Medication Management
7. Symptom Checker
8. Medical History and Health Tracking
9. Healthcare Provider Discovery
10. Judge Demo Experience

---

## 🚀 Getting Started

### Prerequisites

Before setting up the project, ensure you have:

- Node.js installed.
- npm installed.
- Access to the Gemini API.
- A Supabase project.
- The project source code.

### Installation

Clone the repository:

```bash
git clone https://github.com/jishnu08-eng/AarogyaAI.git
```

Navigate to the project directory:

```bash
cd AarogyaAI
```

Install dependencies:

```bash
npm install
```

### Environment Variables

Create a `.env` file in the project root and configure the environment variables required by your application.

Example:

```env
GEMINI_API_KEY=AQ.Ab8RN6Ig2eTdZe9NMTADA0D-HILSqih3IVgOLa-HtD64--KgpQ
SUPABASE_URL=sb_publishable_1nKgthVR_t5jacez0SwCNQ_PcwGKgCe
SUPABASE_ANON_KEY=sb_secret_piz1GNTf4YIjFn3Ssp_VNw_K5cgaRJ2
```

Use the exact variable names expected by your project configuration.

**Important:**
- Never publish private API keys or database service-role keys.
- Keep server-side secrets in secure server-side environment variables.
- Configure appropriate authentication and database access policies.
- Do not commit your `.env` file to the repository.

### Run the Application

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in your terminal to access the application.

*Note: The commands above assume a standard npm-based React project. Available scripts may vary depending on the project configuration.*

---

## 🔒 Privacy and Security

AarogyaAI is designed with the importance of personal health information in mind.

Key considerations include:
- User-specific access to health information.
- Secure authentication.
- Protected medical records.
- Appropriate database access controls.
- Secure handling of API credentials.
- Separation of demonstration data from real patient information.

---

## ⚕️ Medical Disclaimer

AarogyaAI is an AI-assisted healthcare information and wellness platform.

It is intended to help users understand health information, explore wellness resources and organize personal health records.

The application does not replace qualified healthcare professionals, medical consultations, clinical examinations or professional radiological interpretation.

AI-generated observations and explanations may be inaccurate or incomplete. Users should consult qualified medical professionals before making healthcare decisions, changing medications or starting treatments.

---

## 🎯 Our Vision

We envision a future where healthcare information is easier to understand and accessible to everyone.

By combining artificial intelligence, interactive visualization and personalized wellness tools, AarogyaAI aims to make individuals more informed and engaged in their healthcare journey.

**AarogyaAI – Your Health. Understood Better.**

---

*Developed as an AI-powered healthcare technology project.*
