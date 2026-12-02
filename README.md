# fullstack-template

## Docker Variant

What you will need:
* Docker 

Tested on: 
* Docker Engine v20.10.17
* Docker Desktop v4.10.1.

### Useful commands
Inside *`integration`* folder you can use the following commands:

> Run application (and build):
```sh
docker-compose up --build
```

> Run application (with full logging available):
```sh
docker-compose up
```

> Run application (detached mode/with no logging available):
```sh
docker-compose up -d
```

> Stop application:
```sh
docker-compose down
```

> View logs for specific project/container of the application (e.g., backend):
```sh
docker-compose logs -f backend
```

## Verbose Variant

What you will need:
* NodeJS
* Angular
* MongoDB

Tested on: 
* NodeJS v18.12.1
* Angular v14.2.8
* MongoDB v4.4

### Useful commands
Before running the application and after every new node_module is installed using `npm install @package-name`, all project members must execute in both *`backend`* and *`frontend`*:
```sh
npm install
``` 

For frontend, inside *`frontend`* folder:

> Run frontend:
```sh
ng serve
```

> Run frontend (open access from other devices using server's IP):
```sh
ng serve --host 0.0.0.0
```

### Virtual mirror

Open the frontend on `localhost` or HTTPS, then choose **Try on mirror** for an item. The mirror also lists saved archive items so you can select them without returning to the main archive. Combine items from different try-on types in one look; selecting another item of the same type replaces the current one. Start voice control from the mirror and allow microphone access, then try commands such as “add the Sunday blazer,” “remove the shoulder bag,” “turn on camera,” “suggest green T-shirts,” or “save this look.” Add/remove commands match saved item names and metadata; if more than one item matches, say the full item name. The mirror speaks yes/no questions and can use your answers to confirm a search, keep or skip a suggestion, or save a look. Camera and microphone permissions are still controlled by the browser; voice cannot bypass them. Browser speech recognition support varies, and its speech service may process voice input online. Face and pose landmarks are processed in the browser; the webcam stream is not uploaded or recorded. MediaPipe models are downloaded on first use. Voice searches use saved archive items stored in the browser and match item names, categories, and colors. The webcam overlays are temporary 2D category previews, not exact garment-fit simulations.

For backend, inside *`backend`* folder:
> Run backend:
```sh
npm run dev
```

**Do not forget**: mongod.exe (if on Windows) must be running for the Database to be used. 
