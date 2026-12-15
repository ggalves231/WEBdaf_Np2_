echo "Executando migrações do Prisma..."
npx prisma migrate deploy

echo "Executando a carga inicial (seed)..."
npx prisma db seed

echo "Iniciando o servidor Express..."
npm start
