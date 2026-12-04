import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyAxlZTwgvPJsjCTnD2nYPnAKPGQdhTyoJY',
  authDomain: 'gym-rutine1.firebaseapp.com',
  projectId: 'gym-rutine1',
  storageBucket: 'gym-rutine1.firebasestorage.app',
  messagingSenderId: '775178508762',
  appId: '1:775178508762:web:b803c420898d89cf1108e3',
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
