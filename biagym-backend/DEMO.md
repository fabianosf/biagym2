# Dados demonstrativos Mãe Atleta

Somente em banco de desenvolvimento (DEBUG=True), com administrador existente:

```bash
python manage.py seed_demo
```

Cria dez alunas fictícias identificadas com (Demo), sem senha utilizável, sem login e sem cobrança.
O comando também vincula os dois clipes de 10 segundos disponíveis em /aluno/demonstracao. Para outro endereço do frontend, ajuste WEB_ORIGIN antes de importar.

Para cadastrar oito vídeos humanos autorizados, prepare um JSON contendo uma lista de oito URLs HTTPS diretas de MP4, na ordem: agachamento, leg press, elevação pélvica, remada baixa, supino com halteres, rosca bíceps, prancha abdominal, bicicleta ergométrica. Cada clipe deve ter 25–30 segundos; verifique duração, licença e reprodução antes de importar.

```bash
python manage.py seed_demo --videos /caminho/videos.json
```

O comando valida o formato das URLs, não a mídia remota. Os treinos e programa ficam inativos por padrão para não aparecerem no catálogo real. O histórico é fictício. Não execute em banco de clientes.
