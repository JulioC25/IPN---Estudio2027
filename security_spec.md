# Especificación de Seguridad — Plan Admisión IPN 2027

## 1. Invariantes de Datos

1. Todo dato pertenece estrictamente a un único estudiante autenticado y con correo verificado (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. Ningún usuario puede leer, listar ni escribir documentos bajo el `userId` de otro estudiante.
3. El documento `/users/{userId}` debe existir antes de crear registros en sus subcolecciones (Master Gate).
4. Los campos `ownerId`, `areaId` (en `areaProgress`) y `createdAt` son inmutables tras su creación.
5. `createdAt` y `updatedAt` deben coincidir estrictamente con `request.time`.
6. Todas las cadenas de texto y arreglos tienen límites estrictos de tamaño y ningún campo sombra (`hasOnly`) es aceptado.

## 2. Payloads "Dirty Dozen" (Pruebas de Rechazo Esperado)

1. **Identity Spoofing en perfil**: crear `/users/victimUid` estando autenticado como `attackerUid`.
2. **Email sin verificar**: escribir `/users/userA` con `email_verified: false`.
3. **Campo sombra (Shadow Update)**: añadir `isAdmin: true` al actualizar `/users/userA`.
4. **Fuga de PII**: leer `get /users/userB` desde `userA`.
5. **List scraping global**: ejecutar `list /users` desde cualquier usuario autenticado.
6. **ID Poisoning**: crear `/users/userA/areaProgress/{id_de_200_caracteres}`.
7. **Mutación de ownerId**: cambiar `ownerId` al actualizar `/users/userA/areaProgress/A01_1`.
8. **Timestamp falsificado**: enviar `createdAt` distinto a `request.time`.
9. **Valor fuera de rango (Value Poisoning)**: guardar `confidence: 99` o `notes` de 5,000 caracteres.
10. **Array ilimitado**: enviar 20 elementos en `completedCriteria` (límite: 15).
11. **Puntaje inconsistente**: crear un simulacro con `totalCorrect: 150` cuando `totalItems: 140`.
12. **Tipo inválido en subcolección**: enviar `done: "yes"` (string) en `adminMilestones` en lugar de booleano.
