# EET SolMate

Batería solar de balcón: nivel de carga, producción solar y potencia inyectada, a través de la nube de EET.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **EET SolMate** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** e introduzca el **número de serie** de su SolMate y su **contraseña de usuario** (la de la app SolMate). Pulse **Probar la conexión** y guarde. La integración lee su SolMate a través de la nube de EET (requiere acceso a internet, sin conexión local). Opcional: el umbral de batería baja (20 % por defecto) y el intervalo de actualización (5 minutos por defecto).

## Uso

Abra la pestaña **Descubrimiento** y añada el dispositivo **EET SolMate**. Publica el nivel de batería (%), la producción solar (W) y la potencia inyectada en la casa (W), con historial.

## Escenas y paneles

**Disparadores**: _Batería baja_ (el nivel baja al umbral configurado, variable `battery`), _SolMate sin conexión_ y _SolMate de nuevo en línea_.

**Acciones**: _Actualizar el SolMate_, _Ajustar la inyección máxima_ (0 a 800 W), _Ajustar el nivel mínimo de batería_ (0 a 100 %), _Reforzar la inyección_ (potencia y duración en minutos, 0 la detiene).

**Widget**: _Estado del SolMate_ muestra batería, producción solar, potencia inyectada, estado de la nube, los ajustes y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-eet-solmate/issues).
