# Amigo Secreto — sorteo privado

Aplicación para seis participantes con registro individual, PIN personal y revelación privada. El sorteo se genera en el servidor cuando se registra la sexta persona. No hay una pantalla ni una API para que el organizador consulte todos los emparejamientos.

## Publicación recomendada en Netlify

1. Crea un **sitio nuevo** en Netlify (no reemplaces el sitio de SaiKled).
2. Sube este proyecto a un repositorio nuevo de GitHub y conecta ese repositorio al nuevo sitio de Netlify. También puedes desplegarlo con Netlify CLI.
3. Netlify detectará `netlify.toml`: publica la carpeta `public` y despliega la función `api`.
4. En Netlify, verifica que el sitio tenga Netlify Blobs habilitado/operativo. En despliegues vinculados a un sitio, Blobs utiliza el contexto del sitio automáticamente.
5. Abre la URL pública y crea el sorteo.

## Uso

- El organizador crea el sorteo con los seis nombres y comparte el código.
- Cada participante abre la web, ingresa el código, selecciona su nombre y crea un PIN personal.
- Cuando se registra el sexto participante, se genera un ciclo aleatorio: todos regalan a una persona y todos reciben de una persona, sin autoasignaciones.
- Cada persona entra con su nombre y PIN para revelar únicamente su destinatario.

## Privacidad y límites

- No se guardan los PIN en texto plano; se guarda un hash con sal por sorteo.
- La función nunca devuelve la lista de asignaciones completa.
- El código del sorteo no es una contraseña: cada participante debe proteger su PIN.
- El organizador no debe pedir ni conocer los PIN de los demás.
- Los datos permanecen en Netlify Blobs. Para un sorteo casual, comparte el código solo con el grupo.
- No hay recuperación de PIN: si alguien lo olvida, deberá coordinarse una solución nueva antes de revelar los resultados.
- El proyecto no se conecta ni modifica el sitio existente de SaiKled.

## Pruebas antes del sorteo real

1. Instala Node.js y ejecuta `npm install`.
2. Ejecuta `npm test`. La prueba automatizada genera 5.000 sorteos simulados y verifica que no haya autoasignaciones y que cada participante reciba exactamente una vez.
3. Para probar el registro, los PIN y la privacidad de extremo a extremo, despliega este proyecto en un sitio de prueba independiente de SaiKled y utiliza seis nombres ficticios: `Prueba 1` a `Prueba 6`.
4. Registra los seis nombres con PIN distintos. Comprueba que el sexto registro habilite el sorteo; entra con cada cuenta y verifica que cada una vea solo su propio destinatario.
5. Intenta entrar con un PIN incorrecto y con el nombre de otra persona. Ambos intentos deben fallar.

La prueba automatizada valida la lógica de asignación, no sustituye la prueba de integración en Netlify. Este proyecto no se ha desplegado en tu cuenta ni se ha verificado todavía en un sitio público.
