import express, {type Application, type Request, type Response } from "express";

const app: Application = express();
const port = 3000;

app.use(express.urlencoded({ extended: true }));

app.use(express.json());

app.get('/', (_: Request, res: Response) => {
    res.send('serveur fonctionnel');
});


app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});