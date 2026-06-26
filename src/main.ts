import { DonglegonDevice } from "./device";

const app = document.getElementById("app") as HTMLElement;

{
  const btn = document.createElement("button")
  btn.innerText = "Connect with webserial-core";
  btn.addEventListener("click", async () => {
    try {
      const device = new DonglegonDevice();
      await device.connect();
      console.log("connected");
      console.log(device);
    } catch (e) {
      console.error(e);
    }
  })
  app.appendChild(btn);
}


{
  const btn = document.createElement("button")
  btn.innerText = "Connect with webusb";
  let gDevice;
  btn.addEventListener("click", async () => {
    try {
      const device = await navigator.usb.requestDevice({
        filters: []
      });
      gDevice = device;

      await device.open();
      console.log(device);
      
      await device.selectConfiguration(device.configurations[0].configurationValue);
      
      console.log(device.configuration);

      await device.claimInterface(0); // should have interface class 2 (control, IN)
      console.log("claimed interface 0");

      await device.claimInterface(1); // should have interface class 10 (interrupt data, IN and OUT)
      console.log("claimed interface 1");

      for (const i of device.configuration?.interfaces ?? []) {
        console.log(`Interface ${i.interfaceNumber}`);
        for (const alt of i.alternates) {
          console.log(` alternate ${alt.interfaceName}`);
          for (const ep of alt.endpoints) {
            console.log(`  entpoint ${ep.endpointNumber} ${ep.type} ${ep.direction}`)
          }
        }
      }

      console.log("transferIn (receive from device)");
      console.log("transferIn", await device.transferIn(3, 8));
      await new Promise(resolve => setTimeout(resolve, 500));

      console.log("transferOut (send to device)");
      console.log("transferOut", await device.transferOut(2, Uint8Array.from([1, 2, 3, 4, 9, 8, 7, 6]).buffer));
    } catch (e) {
      console.error(e);
    }
  })
  app.appendChild(btn);


  const btn2 = document.createElement("button");
  btn2.innerText = "send";
  btn2.addEventListener("click", async () => {
    try {
      console.log("transferOut", await gDevice.transferOut(2, Uint8Array.from([1, 2, 3, 4, 9, 8, 7, 6]).buffer));
      await new Promise(resolve => setTimeout(resolve, 500));
      console.log("transferIn", await gDevice.transferIn(3, 8));
    } catch (e) {
      console.error(e);
    }
  })
  app.appendChild(btn2);
}