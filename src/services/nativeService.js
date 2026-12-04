import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Geolocation } from '@capacitor/geolocation';
import { LocalNotifications } from '@capacitor/local-notifications';

export async function capturarFoto() {
  const image = await Camera.getPhoto({
    quality: 75,
    allowEditing: false,
    resultType: CameraResultType.DataUrl,
    source: CameraSource.Camera,
  });

  if (!image.dataUrl) {
    throw new Error('Não foi possível obter os dados da fotografia.');
  }

  return image.dataUrl;
}

export async function capturarLocalizacao() {
  try {
    await Geolocation.requestPermissions();
  } catch {
    // Em navegadores desktop requestPermissions pode não estar implementado
  }

  const position = await Geolocation.getCurrentPosition({
    enableHighAccuracy: true,
    timeout: 15000,
  });

  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
  };
}

export async function notificarGeorreferenciamento(logradouro, latitude, longitude) {
  try {
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') return;

    await LocalNotifications.schedule({
      notifications: [
        {
          id: Math.floor(Date.now() % 2147483647),
          title: 'AsfaltoZero • Registro Confirmado',
          body: `Georreferenciamento viário salvo em ${logradouro} (${latitude.toFixed(5)}, ${longitude.toFixed(5)}).`,
          schedule: { at: new Date(Date.now() + 1000) },
        },
      ],
    });
  } catch (err) {
    console.warn('Notificação local indisponível neste ambiente:', err);
  }
}

export async function dataUrlParaBlob(dataUrl) {
  const response = await fetch(dataUrl);
  return await response.blob();
}