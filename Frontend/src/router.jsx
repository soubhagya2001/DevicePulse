import page from "page";
import Signup from "./pages/Signup";
import Login from "./pages/Login";
import Home from "./pages/Home";
import ConnectMQTT from "./pages/ConnectMQTT";

export default function router() {
  page("/", Login);
  page("/signup", Signup);
  page("/home", Home);
  page("/connect-mqtt",ConnectMQTT);
  page();
}
