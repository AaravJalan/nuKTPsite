import { lazy, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import firebase from "firebase/compat/app";
import "firebase/compat/auth";
import "firebase/compat/functions";
import { getDatabase, connectDatabaseEmulator } from "firebase/database";
import { getStorage, connectStorageEmulator } from "firebase/storage";
import { isLocalPortalDemo, isReadOnlyLivePortal } from "./localPortal/config";
import { demoFirebase, demoDatabase, demoStorage, loadLocalMemberSnapshot } from "./localPortal/runtime";
import { createReadOnlyFirebase } from "./localPortal/readOnly";

const MemberPage = lazy(() => import("@portal/AppContainer"));
const MemberLogin = lazy(() => import("@auth/GoogleRedirect"));
const SignUp = lazy(() => import("@auth/SignUp"));
const NewUserCont = lazy(() => import("@auth/NewUserCont"));
const LivePortalGate = lazy(() => import("./localPortal/LivePortalGate"));

const firebaseConfig = {
  apiKey: "AIzaSyBY_olTq-IJkQs1-VXTCgxIUzlD7_-3MXQ",
  authDomain: isReadOnlyLivePortal ? "ktp-site.firebaseapp.com" : "www.ktpnu.com",
  projectId: "ktp-site",
  storageBucket: "ktp-site.appspot.com",
  messagingSenderId: "239929865580",
  appId: "1:239929865580:web:8871c4295a78dc93076f49",
  measurementId: "G-K67BS563H9",
  databaseURL: "https://ktp-site-default-rtdb.firebaseio.com/",
};

const app = firebase.apps.length ? firebase.apps[0] : firebase.initializeApp(firebaseConfig);
const provider = new firebase.auth.GoogleAuthProvider();
provider.addScope("https://www.googleapis.com/auth/userinfo.profile");
if (isReadOnlyLivePortal) provider.setCustomParameters({ prompt: "select_account" });

let database: any;
let storage: any;

if (isLocalPortalDemo) {
  database = demoDatabase;
  storage = demoStorage;
} else if (!isReadOnlyLivePortal && ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname)) {
  database = getDatabase();
  storage = getStorage();
  connectDatabaseEmulator(database, "localhost", 9000);
  connectStorageEmulator(storage, "localhost", 9199);
  firebase.functions().useEmulator("localhost", 5001);
  firebase.auth().useEmulator("http://localhost:9099");
  if (!sessionStorage.getItem("givenWarning")) {
    alert(
      "Initializing in emulator mode. If you aren't a developer, contact ktpnorthwesterntech@gmail.com immediately."
    );
    sessionStorage.setItem("givenWarning", "true");
  }
} else {
  storage = getStorage(app);
  database = getDatabase(app);
}

const portalFirebase = isLocalPortalDemo ? demoFirebase : isReadOnlyLivePortal ? createReadOnlyFirebase(firebase) : firebase;
const localPortalAccess = isLocalPortalDemo || isReadOnlyLivePortal;
const snapshotPromise = isLocalPortalDemo ? loadLocalMemberSnapshot() : Promise.resolve();

export type PortalRoute = "member" | "login" | "signup" | "newuser";

/** Lazily initializes Firebase/local-portal runtime only when visiting portal or auth routes. */
export default function PortalEntry({ route }: { route: PortalRoute }) {
  const [ready, setReady] = useState(!isLocalPortalDemo);

  useEffect(() => {
    if (!isLocalPortalDemo) return;
    let active = true;
    snapshotPromise.then(() => {
      if (active) setReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!ready) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-gray-500">Loading...</div>;
  }

  if (route === "member") {
    const memberPage = <MemberPage firebase={portalFirebase} database={database} storage={storage} />;
    return isReadOnlyLivePortal ? (
      <LivePortalGate firebase={portalFirebase} provider={provider} database={database}>
        {memberPage}
      </LivePortalGate>
    ) : memberPage;
  }

  if (localPortalAccess) {
    return <Navigate to="/member" replace />;
  }

  if (route === "login") {
    return <MemberLogin firebase={firebase} provider={provider} database={database} />;
  }
  if (route === "signup") {
    return <SignUp firebase={firebase} database={database} provider={provider} />;
  }
  return <NewUserCont firebase={firebase} provider={provider} database={database} storage={storage} />;
}
