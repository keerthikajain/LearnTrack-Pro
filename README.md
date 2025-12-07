# LearnTrack Pro

A React Native (Expo-managed) mobile app for students to plan courses, create assignments, log study time, and view progress analytics.

## Features

- **Course Management**: Create, edit, and track courses with completion percentages
- **Assignment Tracking**: Manage assignments with due dates, estimated time, and study logging
- **Analytics Dashboard**: View study hours, completion rates, and progress metrics with Victory Native charts
- **Reminders**: Create and manage reminders with due dates
- **User Profile**: View profile information and manage account settings
- **Authentication**: Login and signup with local storage
- **Sample Data Import**: Quick setup with pre-populated courses and assignments
- **Modern UI**: Purple-themed interface with React Native Paper components
- **Accessibility**: Full screen reader support and accessibility labels

## Tech Stack

- **Expo** (managed workflow)
- **React Native Paper** (UI components)
- **React Navigation** (native-stack)
- **expo-sqlite** (local database)
- **date-fns** (date utilities)
- **uuid** (ID generation)
- **@react-native-community/datetimepicker** (date picker)
- **victory-native** (charts for analytics dashboard)
- **react-native-svg** (required for Victory Native)

## Installation

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- Expo Go app on your mobile device (for testing)

### Setup

1. **Clone the repository** (or navigate to project directory):
   ```bash
   cd D:\LearnTrackPro1
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

   If you encounter peer dependency conflicts:
   ```bash
   npm install --legacy-peer-deps
   ```

3. **Install additional packages** (if not already installed):
   ```bash
   npx expo install @react-native-community/datetimepicker
   npx expo install react-native-get-random-values
   ```

## Running the App

### Start Development Server

```bash
npx expo start
```

Or with cache cleared (if experiencing issues):

```bash
npx expo start -c
```

### Platform Options

- **Press `a`** - Open on Android emulator
- **Press `i`** - Open on iOS simulator
- **Scan QR code** - Open in Expo Go on your device
- **Press `w`** - Open in web browser

## Sample Data Import

### Method 1: In-App Import (Recommended)

1. Open the app
2. Navigate to **Settings** (from Home screen)
3. Tap **"Import sample data"** button
4. Confirm the import
5. You'll get 5 sample courses and 15 assignments

### Method 2: Manual Import Script

The `scripts/import_sample.js` file is a placeholder. For React Native apps, use the in-app import feature in Settings.

## Project Structure

```
D:\LearnTrackPro1\
├── App.js                    # Root component with navigation
├── app.json                   # Expo configuration
├── package.json              # Dependencies
├── sample_dataset.json       # Sample data (5 courses, 15 assignments)
├── src/
│   ├── theme.js              # Purple theme configuration
│   ├── utils/
│   │   └── metrics.js        # Analytics helper functions
│   └── navigation/
│       ├── index.js          # Navigation stack setup
│       ├── db/
│       │   ├── sqlite.js     # Database initialization
│       │   ├── queries.js    # Course CRUD operations
│       │   └── assignments.js # Assignment CRUD operations
│       └── screens/
│           ├── HomeScreen.js           # Landing hub
│           ├── CoursesListScreen.js    # Course list
│           ├── CourseDetailScreen.js   # Course details
│           ├── CourseFormScreen.js     # Course form
│           ├── AssignmentsScreen.js    # Assignments list
│           ├── AssignmentFormScreen.js # Assignment form
│           ├── AssignmentDetailScreen.js # Assignment details
│           ├── DashboardScreen.js      # Analytics dashboard
│           ├── RemindersScreen.js       # Reminders management
│           ├── ProfileScreen.js        # User profile
│           ├── LoginScreen.js          # Login
│           ├── SignupScreen.js         # Signup
│           └── SettingsScreen.js       # Settings & data tools
└── scripts/
    └── import_sample.js      # Sample data import script
```

## Key Features

### Courses
- Create courses with title, code, and expected hours
- View course completion percentage
- See assignment count per course
- Edit and delete courses

### Assignments
- Create assignments with title, description, due date, and estimated time
- Filter by course or status (all/due/completed/open)
- Mark assignments as complete/incomplete
- Log study time for each assignment
- View assignment details and statistics

### Dashboard
- Summary cards: total courses, assignments, completion rate, study hours
- Study hours per course (progress bars)
- Completion percentage by course (progress bars)
- Quick navigation to Courses and Assignments

### Dashboard
- Summary cards: total courses, assignments, completion rate, study hours
- Study hours per course (Victory Native bar chart with fallback)
- Completion percentage by course (Victory Native pie chart with fallback)
- Upcoming deadlines (next 7 days)
- Quick navigation to Courses and Assignments

### Reminders
- Create reminders with title and due date
- Edit and delete reminders
- View all reminders in chronological order
- Export to calendar (placeholder for future enhancement)

### Profile & Authentication
- User profile with avatar, name, email, and phone
- Login and signup with local storage
- Logout functionality
- Settings navigation

### Settings
- Privacy information (local data storage)
- Import sample data (dev feature)
- Clear database (dev feature)

## Database Schema

### Courses Table
- `id` (TEXT PRIMARY KEY)
- `title` (TEXT)
- `code` (TEXT)
- `color` (TEXT)
- `expected_hours` (INTEGER)
- `created_at` (INTEGER)

### Assignments Table
- `id` (TEXT PRIMARY KEY)
- `course_id` (TEXT, FOREIGN KEY)
- `title` (TEXT)
- `description` (TEXT)
- `due_date` (INTEGER)
- `estimated_minutes` (INTEGER)
- `study_time_minutes` (INTEGER, DEFAULT 0)
- `completed` (INTEGER, DEFAULT 0)
- `created_at` (INTEGER)

### Reminders Table
- `id` (TEXT PRIMARY KEY)
- `title` (TEXT)
- `due_date` (INTEGER)
- `created_at` (INTEGER)

## Theme Colors

- **Primary Purple**: `#7C4DFF`
- **Accent Mauve**: `#C39AFF`
- **Coral Highlight**: `#FF8A80`
- **Background**: `#F7F7FB`
- **Card**: `#FFFFFF`
- **Muted Text**: `#6B6B7A`
- **Strong Text**: `#101019`

## Building for Production

### Android

```bash
eas build -p android
```

### iOS

```bash
eas build -p ios
```

Note: Requires EAS (Expo Application Services) account setup.

## Troubleshooting

### Metro Bundler Issues

If you see module resolution errors:

```bash
npx expo start -c
```

### SQLite Errors

The app uses `expo-sqlite` with async API. If you see `openDatabase` errors, ensure you're using the latest version:

```bash
npx expo install expo-sqlite
```

### UUID Errors

If you see `crypto.getRandomValues` errors, ensure `react-native-get-random-values` is imported at the top of `App.js`:

```javascript
import 'react-native-get-random-values';
```

## Development Notes

- All data is stored locally in SQLite
- No server/backend required
- Works offline
- Sample data can be imported from Settings screen
- Database is cleared when app is uninstalled (standard Expo behavior)

## License

Private project - All rights reserved
