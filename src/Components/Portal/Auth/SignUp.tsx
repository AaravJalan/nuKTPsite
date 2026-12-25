import React from "react";
import { Navigate } from "react-router-dom";
import Swal from "sweetalert2";
import { ref, child, get } from "../../../localPortal/database";
import {
  clearPortalSessionHint,
  getPortalSessionHint,
  setPortalSessionHint,
} from "../../../utils/portalSessionHint";
import PCGroup from "@images/Branding/groupPC-min.jpg";
import Logo from "@images/Branding/Logo.png";
import "../portal.css";
import "../portal-world.css";
import "../../../styles/terminal-theme.css";

type AuthProps = {
  firebase: any;
  provider: any;
  database: any;
};

type AuthState = {
  redirectTo: string | null;
};

class SignUp extends React.Component<AuthProps, AuthState> {
  state: AuthState = {
    redirectTo: null,
  };

  private active = false;
  private authRevision = 0;
  private popupSigningIn = false;
  private unsubscribeAuth?: () => void;

  componentDidMount() {
    this.active = true;
    const unsubscribe = this.props.firebase.auth().onAuthStateChanged((user: any) => {
      if (this.popupSigningIn) return;
      const request = ++this.authRevision;

      if (!user) {
        clearPortalSessionHint();
        return;
      }

      if (getPortalSessionHint() === user.uid) {
        if (this.active) this.setState({ redirectTo: "/member" });
        return;
      }

      const dbRef = ref(this.props.database);
      get(child(dbRef, "users/" + user.uid))
        .then((snapshot: any) => {
          if (!this.active || request !== this.authRevision || this.popupSigningIn) return;
          if (snapshot.exists()) {
            const val = snapshot.val();
            if (val["allowed"] === true && val["signed_up"]) {
              setPortalSessionHint(user.uid);
              this.setState({ redirectTo: "/member" });
              return;
            } else if (val["allowed"] === false) {
              clearPortalSessionHint();
              alert("Incorrect sign out");
              this.props.firebase.auth().signOut();
            } else {
              clearPortalSessionHint();
            }
          } else if (window.location.hostname === "localhost") {
            clearPortalSessionHint();
            this.setState({ redirectTo: "/newuser" });
            return;
          } else {
            clearPortalSessionHint();
          }
        })
        .catch(() => {});
    });

    if (typeof unsubscribe === "function") {
      this.unsubscribeAuth = unsubscribe;
    }
  }

  componentWillUnmount() {
    this.active = false;
    this.authRevision++;
    this.unsubscribeAuth?.();
  }

  private navigateTo(path: string) {
    this.popupSigningIn = false;
    if (this.active) {
      this.setState({ redirectTo: path });
    } else {
      window.location.href = path;
    }
  }

  completeSignin(result: any) {
    var user = result.user;
    if (!user.email.includes("northwestern.edu") && window.location.hostname !== "localhost") {
      this.popupSigningIn = false;
      clearPortalSessionHint();
      this.props.firebase.auth().signOut();
      Swal.fire({
        icon: "error",
        title: "Login from non-northwestern email",
        text: "Close this popup to signup with your northwestern email",
      }).then(() => {
        window.location.reload();
      });
      return;
    }

    let timerInterval: ReturnType<typeof setInterval> | undefined;
    sessionStorage.setItem("fullName", user.displayName);
    sessionStorage.setItem("emailAddress", user.email);
    sessionStorage.setItem("photoURL", user.photoURL);
    const dbRef = ref(this.props.database);
    get(child(dbRef, "users/" + user.uid))
      .then((user_snapshot: any) => {
        if (!user_snapshot.exists()) {
          if (window.location.hostname === "localhost") {
            Swal.fire({
              title: "Welcome Developer",
              icon: "success",
              text: "Redirecting to account creation (Dev Mode)",
              timer: 2000,
              timerProgressBar: true,
              willClose: () => {
                clearInterval(timerInterval);
              },
            }).then(() => this.navigateTo("/newuser"));
            return;
          }
          this.popupSigningIn = false;
          Swal.fire({
            icon: "error",
            title: "UID not in database",
            text: "Developer error: this shouldn't happen",
          });
        } else if (user_snapshot.val()["authorized"] === false) {
          this.popupSigningIn = false;
          clearPortalSessionHint();
          this.props.firebase.auth().signOut();
          Swal.fire({
            title: "Invalid email",
            icon: "error",
            text: "We have not added your account to our system (you are not a ktp member, pledge, or alumni). If you believe this is an error, please contact ktpnorthwesterntech@gmail.com",
          }).then(() => {
            window.location.reload();
          });
        } else if (user_snapshot.val()["signed_up"]) {
          setPortalSessionHint(user.uid);
          Swal.fire({
            title: "You are already signed up, " + user.displayName + ".",
            icon: "success",
            text: "Redirecting you to the member portal...",
            timer: 2000,
            timerProgressBar: true,
            willClose: () => {
              clearInterval(timerInterval);
            },
          }).then(() => this.navigateTo("/member"));
        } else {
          //needs_signup
          Swal.fire({
            title: "Welcome to KTP, " + user.displayName,
            icon: "success",
            text: "We've verified your information, redirecting to account creation",
            timer: 4000,
            timerProgressBar: true,
            willClose: () => {
              clearInterval(timerInterval);
            },
          }).then(() => this.navigateTo("/newuser"));
        }
      })
      .catch((err: any) => {
        this.popupSigningIn = false;
        if (String(err).includes("Permission") || String(err).includes("PERMISSION")) {
          clearPortalSessionHint();
          this.props.firebase.auth().signOut();
          Swal.fire({
            title: "Invalid email",
            icon: "error",
            text: "We have not added your account to our system (you are not a ktp member, pledge, or alumni). If you believe this is an error, please contact ktpnorthwesterntech@gmail.com",
          }).then(() => {
            window.location.reload();
          });
        }
      });
  }

  signIn = () => {
    this.popupSigningIn = true;
    this.props.firebase
      .auth()
      .signInWithPopup(this.props.provider)
      .then((result: any) => this.completeSignin(result))
      .catch((error: { code?: string; message?: string }) => {
        this.popupSigningIn = false;
        if (error.code === "auth/popup-blocked" || error.code === "auth/popup-closed-by-user") {
          window.location.href = "/login";
          return;
        }
        if (error.message?.toUpperCase().includes("PERMISSION")) {
          this.props.firebase.auth().signOut();
          Swal.fire({
            title: "Account not found",
            icon: "error",
            text: "If you need access to the member portal, please contact ktpnorthwesterntech@gmail.com.",
          }).then(() => window.location.reload());
          return;
        }
        Swal.fire({
          title: "Couldn’t sign in",
          icon: "error",
          text: "Please try again with your Northwestern Google account.",
        });
      });
  };

  render() {
    if (this.state.redirectTo) {
      return <Navigate to={this.state.redirectTo} replace />;
    }

    return (
      <main className="ktp-portal portal-auth member-sign-in flex">
        <div className="member-sign-in-panel flex-1 px-6 py-12 lg:flex-none lg:px-20 xl:px-24">
          <div className="mx-auto w-full max-w-md pt-4 lg:w-[28rem] lg:pt-10">
            <img className="h-12 w-auto brightness-0 invert" src={Logo} alt="Kappa Theta Pi" />
            <h1 className="mt-6">
              Welcome to <span className="inline-block">Kappa Theta Pi!</span>
            </h1>
            <p className="mt-2 text-sm font-medium">
              Use your Northwestern email to sign in.
            </p>

            <div className="mt-8 flex items-center gap-2 text-sm font-medium">
              <span className="flex-1 border-t border-[var(--terminal-line)]" />
              Member Portal
              <span className="flex-1 border-t border-[var(--terminal-line)]" />
            </div>

            <button
              type="button"
              className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white lg:min-h-9"
              onClick={this.signIn}
            >
              <svg className="h-5 w-5" aria-hidden="true" fill="currentColor" viewBox="0 0 50 50">
                <path
                  fillRule="evenodd"
                  d="M 25.996094 48 C 13.3125 48 2.992188 37.683594 2.992188 25 C 2.992188 12.316406 13.3125 2 25.996094 2 C 31.742188 2 37.242188 4.128906 41.488281 7.996094 L 42.261719 8.703125 L 34.675781 16.289063 L 33.972656 15.6875 C 31.746094 13.78125 28.914063 12.730469 25.996094 12.730469 C 19.230469 12.730469 13.722656 18.234375 13.722656 25 C 13.722656 31.765625 19.230469 37.269531 25.996094 37.269531 C 30.875 37.269531 34.730469 34.777344 36.546875 30.53125 L 24.996094 30.53125 L 24.996094 20.175781 L 47.546875 20.207031 L 47.714844 21 C 48.890625 26.582031 47.949219 34.792969 43.183594 40.667969 C 39.238281 45.53125 33.457031 48 25.996094 48 Z"
                  clipRule="evenodd"
                />
              </svg>
              Sign in with Google
            </button>
          </div>
        </div>
        <div className="relative hidden flex-1 lg:block">
          <img className="absolute inset-0 h-full w-full object-cover" src={PCGroup} alt="" />
        </div>
      </main>
    );
  }
}

export default SignUp;
