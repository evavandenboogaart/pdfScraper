import fs from 'fs';
import { parse } from 'node-html-parser';
import { Readable } from 'stream';
import { finished } from 'stream/promises';

(async () => { 
    var args = process.argv.slice(2);
    const { body } = await fetch(args);
    const plainTextBody = await new Response(body).text();

    const document = parse(plainTextBody);
    
    const links = document.getElementsByTagName("a");
    const pdfs = [].slice.call(links).reduce((acc, anchor) => {
        const href = anchor.getAttribute("href");
        if (href && (href.endsWith(".pdf") || href.endsWith(".wav") || href.endsWith(".mp4") || href.endsWith(".zip"))) {
            acc.push(href)
        }
        return acc;
    }, []);

    const downloadFile = async (index) => {
        const split = pdfs[index].split("/");
        split.shift();
        split.shift();
        split.shift();
        const fileName = split[split.length - 1];

        split.pop();
        const path = split.join("/")

        await fs.promises.mkdir(`./dump/${decodeURI(path)}`, { recursive: true }, (err) => {
            console.log(err);
        }); 

        console.log(`downloading file ${index + 1} of ${pdfs.length}`);
        const res = await fetch(pdfs[index]);

        const fileStream = fs.createWriteStream(`./dump/${decodeURI(path)}/${decodeURI(fileName)}`, { flags: 'wx' });
        await finished(Readable.fromWeb(res.body).pipe(fileStream));

        if (index + 1 < pdfs.length) downloadFile(index + 1);
    }

    downloadFile(0);
})();