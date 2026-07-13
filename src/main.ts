import { mount } from 'svelte';
import "./style.scss";
import App from "./components/App.svelte"

const appDiv = document.getElementById("app") as HTMLElement;

mount(App, {
  target: appDiv,
  props: {}
});