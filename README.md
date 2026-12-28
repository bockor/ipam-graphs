# NRA IPAM Graphs

### Get fresh and attested Site Network yFiles Graphs using the NRA Datasets.

#### yFiles for HTML, Diagramming in the browser: <https://www.yfiles.com/the-yfiles-sdk/web/yfiles-for-html>

##### Setup and startup

##### Configure path to the databases in config.ini

```sh
ib9 = /path/to/ipam-graphs/ib9_development.db
asknra = /path/to/ipam-graphs/asknra_development.db
```

###### Create Virtual Environment and Launch

```sh
 bockor@home python3.13 -m venv .venv
 bockor@home . .venv/bin/activate
(.venv) bockor@home pip install -r requirements.txt
(.venv) bockor@home ipam-graphs % python ipam_graphs.py

 * Serving Flask app 'ipam_graphs'
 * Debug mode: on
WARNING: This is a development server. Do not use it in a production deployment. Use a production WSGI server instead.
 * Running on all addresses (0.0.0.0)
 * Running on http://127.0.0.1:8888
 * Running on http://192.168.1.5:8888
Press CTRL+C to quit
 * Restarting with stat
 * Debugger is active!
* Debugger PIN: 704-935-941
127.0.0.1 - - [23/Dec/2026 18:40:45] "GET /graphz/site/RAINY%20SITE HTTP/1.1" 201 -
```

### Test Graph with more or less relevant data

![Demo Graph](png/demo.png)
