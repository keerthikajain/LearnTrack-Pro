# 🚀 Quick Start - Firebase Migration

## Step 1: Install Firebase
```bash
npm install firebase
```

## Step 2: Configure Firebase

**File to edit:** `src/config/firebase.js` (lines 9-15)

Replace with your Firebase config from [Firebase Console](https://console.firebase.google.com/):

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

## Step 3: Enable Email/Password in Firebase

1. Go to Firebase Console
2. Click **Authentication** → **Sign-in method**
3. Enable **Email/Password**
4. Click **Save**

## Step 4: Run the App
```bash
npx expo start
```

## ✅ Done!

Your app now uses Firebase Authentication with:
- Real-time form validation
- Inline error messages
- Welcome popups
- Persistent login
- Same UI/UX
- SQLite unchanged

---

## 📁 Files Changed

### Created:
- `src/config/firebase.js` - Firebase config (PASTE YOUR CONFIG HERE)
- `src/utils/firebaseAuth.js` - Auth utilities

### Modified:
- `src/navigation/screens/LoginScreen.js` - Firebase login
- `src/navigation/screens/SignupScreen.js` - Firebase signup
- `src/navigation/index.js` - Persistent login
- `src/navigation/screens/ProfileScreen.js` - Firebase logout
- `src/navigation/screens/HomeScreen.js` - Firebase logout

### Unchanged:
- All SQLite database files
- All course/assignment screens
- All UI/UX design

---

## 🧪 Test It

1. Sign up with a new email
2. See welcome popup
3. Close and reopen app (should stay logged in)
4. Logout from three-dots menu
5. Login again (should see welcome popup)

---

For detailed documentation, see:
- `FIREBASE_MIGRATION_GUIDE.md` - Complete setup guide
- `FIREBASE_CHANGES_SUMMARY.md` - All changes explained
