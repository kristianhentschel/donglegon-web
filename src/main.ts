import { DonglegonDevice } from "./device";

const device = new DonglegonDevice();

const app = document.getElementById("app") as HTMLElement;

{
  const btn = document.createElement("button")
  btn.innerText = "Connect";
  btn.addEventListener("click", async () => {
    try {
      await device.connect();
      console.log("connected");
      console.log(device);
    } catch (e) {
      console.error(e);
    }
  })
  app.appendChild(btn);
}