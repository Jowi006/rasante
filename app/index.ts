import { registerRootComponent } from 'expo';
import './src/plataforma/gps';   // la tarea de ubicacion tiene que quedar registrada antes que nada
import App from './src/App';
registerRootComponent(App);
