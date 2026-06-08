import { Platform } from 'react-native';

export let auth: any;

if (Platform.OS === 'web') {
  // ─── Configuração do Firebase para Web ──────────────────────────────────────
  const { initializeApp, getApps, getApp } = require('firebase/app');
  const { getAuth, GoogleAuthProvider } = require('firebase/auth');

  const firebaseConfig = {
    apiKey: "AIzaSyCGixRAglf3UtHePM2CiVlmhjyoQCQ1DS4",
    authDomain: "hydrolembre.firebaseapp.com",
    projectId: "hydrolembre",
    storageBucket: "hydrolembre.firebasestorage.app",
    messagingSenderId: "884021039201",
    appId: "1:884021039201:android:74201ce3905d053bb3da20"
  };

  // Inicializa o app Firebase no Web
  const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
  const webAuth = getAuth(app);

  // Adaptador para unificar a sintaxe clássica do React Native Firebase
  // com o SDK do Firebase Web v9/v10
  const webAuthAdapter = {
    onAuthStateChanged: (callback: any) => {
      const { onAuthStateChanged } = require('firebase/auth');
      return onAuthStateChanged(webAuth, callback);
    },
    signInWithEmailAndPassword: (email: any, password: any) => {
      const { signInWithEmailAndPassword } = require('firebase/auth');
      return signInWithEmailAndPassword(webAuth, email, password);
    },
    createUserWithEmailAndPassword: (email: any, password: any) => {
      const { createUserWithEmailAndPassword } = require('firebase/auth');
      return createUserWithEmailAndPassword(webAuth, email, password);
    },
    signOut: () => {
      const { signOut } = require('firebase/auth');
      return signOut(webAuth);
    },
    signInWithGoogle: async () => {
      const { signInWithPopup } = require('firebase/auth');
      const provider = new GoogleAuthProvider();
      return signInWithPopup(webAuth, provider);
    },
    get currentUser() {
      const user = webAuth.currentUser;
      if (!user) return null;
      return {
        ...user,
        updateProfile: (profileData: { displayName?: string; photoURL?: string }) => {
          const { updateProfile } = require('firebase/auth');
          return updateProfile(user, profileData);
        },
        get displayName() { return user.displayName; },
        get email() { return user.email; },
        get uid() { return user.uid; }
      };
    }
  };

  auth = () => webAuthAdapter;
} else {
  // ─── Configuração do React Native Firebase Nativo (Android/iOS) ──────────────
  const nativeAuth = require('@react-native-firebase/auth').default;
  const { GoogleSignin } = require('@react-native-google-signin/google-signin');

  // Configura o Google Sign-In nativo.
  // IMPORTANTE: Insira seu Web Client ID do console Firebase para autenticação nativa funcionar.
  GoogleSignin.configure({
    // Substitua pelo seu Web Client ID se necessário para produção nativa
    webClientId: '884021039201-clknv6fve61v7m1v5c7b919tcdsc71gq.apps.googleusercontent.com', 
    offlineAccess: true,
  });

  const nativeAuthAdapter = {
    onAuthStateChanged: (callback: any) => {
      return nativeAuth().onAuthStateChanged(callback);
    },
    signInWithEmailAndPassword: (email: any, password: any) => {
      return nativeAuth().signInWithEmailAndPassword(email, password);
    },
    createUserWithEmailAndPassword: (email: any, password: any) => {
      return nativeAuth().createUserWithEmailAndPassword(email, password);
    },
    signOut: () => {
      return nativeAuth().signOut();
    },
    signInWithGoogle: async () => {
      await GoogleSignin.hasPlayServices();
      const { idToken } = await GoogleSignin.signIn();
      const googleCredential = nativeAuth.GoogleAuthProvider.credential(idToken);
      return nativeAuth().signInWithCredential(googleCredential);
    },
    get currentUser() {
      const user = nativeAuth().currentUser;
      if (!user) return null;
      return user; // Já possui o método updateProfile({ displayName }) nativo
    }
  };

  auth = () => nativeAuthAdapter;
}

// ─── Firebase Storage para fotos de perfil ─────────────────────────────────────
export async function uploadProfilePhoto(fileUri: string, userId: string): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      const { getStorage, ref, uploadBytes, getDownloadURL } = require('firebase/storage');
      const { initializeApp, getApps, getApp } = require('firebase/app');

      const firebaseConfig = {
        apiKey: "AIzaSyCGixRAglf3UtHePM2CiVlmhjyoQCQ1DS4",
        authDomain: "hydrolembre.firebaseapp.com",
        projectId: "hydrolembre",
        storageBucket: "hydrolembre.firebasestorage.app",
        messagingSenderId: "884021039201",
        appId: "1:884021039201:android:74201ce3905d053bb3da20"
      };

      const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
      const storage = getStorage(app);

      // Fetch the image and convert to blob
      const response = await fetch(fileUri);
      const blob = await response.blob();

      // Upload to Firebase Storage
      const storageRef = ref(storage, `profile-photos/${userId}`);
      await uploadBytes(storageRef, blob);

      // Get download URL
      const downloadURL = await getDownloadURL(storageRef);
      return downloadURL;
    } else {
      // React Native / Expo
      const storage = require('@react-native-firebase/storage').default;
      const FileSystem = require('expo-file-system');

      try {
        // Read file as base64
        const base64 = await FileSystem.readAsStringAsync(fileUri, { encoding: FileSystem.EncodingType.Base64 });

        // Upload to Firebase Storage
        const ref = storage().ref(`profile-photos/${userId}`);
        await ref.putString(base64, 'base64', { contentType: 'image/jpeg' });

        // Get download URL
        const downloadURL = await ref.getDownloadURL();
        return downloadURL;
      } catch (error) {
        console.error('Erro ao ler ou fazer upload de arquivo:', error);
        return null;
      }
    }
  } catch (error) {
    console.error('Erro ao fazer upload da foto:', error);
    return null;
  }
}

export async function deleteProfilePhoto(userId: string): Promise<boolean> {
  try {
    if (Platform.OS === 'web') {
      const { getStorage, ref, deleteObject } = require('firebase/storage');
      const { initializeApp, getApps, getApp } = require('firebase/app');

      const firebaseConfig = {
        apiKey: "AIzaSyCGixRAglf3UtHePM2CiVlmhjyoQCQ1DS4",
        authDomain: "hydrolembre.firebaseapp.com",
        projectId: "hydrolembre",
        storageBucket: "hydrolembre.firebasestorage.app",
        messagingSenderId: "884021039201",
        appId: "1:884021039201:android:74201ce3905d053bb3da20"
      };

      const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
      const storage = getStorage(app);

      const storageRef = ref(storage, `profile-photos/${userId}`);
      await deleteObject(storageRef);
      return true;
    } else {
      // React Native
      const storage = require('@react-native-firebase/storage').default;
      const ref = storage().ref(`profile-photos/${userId}`);
      await ref.delete();
      return true;
    }
  } catch (error) {
    console.error('Erro ao deletar foto de perfil:', error);
    return false;
  }
}
