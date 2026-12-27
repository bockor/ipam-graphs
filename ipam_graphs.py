'''
ABOUT:  Get fresh and attested Site Network Inventory data in graphml format 
                from the NRA Data Repository. 
AUTHOR: bruno@nra
DATE:   22 DEC 2026
VERSION: 0.1
'''

from flask import Flask, request, Response, render_template, send_from_directory, jsonify
from configparser import ConfigParser
from sqlware import *
import json

# Read Config File
parser = ConfigParser()
parser.read('config.ini')
DEBUG = parser.getboolean('DEFAULT', 'DEBUG')
server_host = parser.get('DEFAULT', 'host')
server_port = parser.getint('DEFAULT', 'port')
server_debugger = parser.getboolean('DEFAULT', 'debugger')
server_reloader = parser.getboolean('DEFAULT', 'reloader')

# Initialize Flask (configured to use your existing './views' and 'static' folders)
app = Flask(__name__, template_folder='views', static_folder='static')


# Basic URL route to test whether Flask is responding properly
@app.route('/', methods=['GET'])
def index():
    return "<h2>Hooray dude, it works!</h2>"


""" Search in asknra.db, site table for
html page autocompletion suggestions """
@app.route('/autocomplete', methods=['GET'])
def autocomplete():
    search_for = request.args.get('q', '').strip()

    try:
        site_suggestions = query_asknra_search_sites(search_for)
        return Response(json.dumps(site_suggestions), status=201, mimetype='application/json')
    except Exception as e:
        return Response(json.dumps({"error": str(e)}), status=500, mimetype='application/json')


@app.route('/graphz/site/<somesite>', methods=['GET'])
def get_site_info(somesite):
    retrieve_faz = True
    RETRIEVE_INFRA = True
    GROUP_BY_ROUTING_DOMAIN = True
    SITENAME_NODE = True

    # Get network/gateway nodes from db
    network_nodes = query_ib9_network_nodes_from_site(somesite)

    # CREATE NODE FOR SELECTED SITE
    if SITENAME_NODE:
        network_nodes.append({'id': somesite, 'type': 'site'})

    if retrieve_faz:
        faz_nodes = query_ib9_faz_nodes_from_site(somesite)
        network_nodes.extend(faz_nodes)

    # Get infra nodes from db (connected to gateway AND without site)
    if RETRIEVE_INFRA:
        infra_nodes = query_ib9_infra_nodes_from_site(somesite)
        network_nodes.extend(infra_nodes)

    nodes = [dict(node) for node in network_nodes]

    # Get (routing_domain aka rd) groupnodes from db
    if GROUP_BY_ROUTING_DOMAIN:
        rd_groupnodes = query_ib9_groupnodes_from_site(somesite)
        if RETRIEVE_INFRA:
            rd_groupnodes.append({"id": "infra"})
        groupnodes = [dict(groupnode) for groupnode in rd_groupnodes]
    else:
        groupnodes = {}

    # Get network/gateway edges from db
    network_edges = query_ib9_network_edges_from_site(somesite)
    if retrieve_faz:
        faz_edges = query_ib9_faz_edges_from_site(somesite)
        network_edges.extend(faz_edges)

    if RETRIEVE_INFRA:
        infra_edges = query_ib9_infra_edges_from_site(somesite)
        network_edges.extend(infra_edges)

    # CREATE EDGES FOR SELECTED SITENAME <> GATEWAYS
    if SITENAME_NODE:
        for node in network_nodes:
            try:
                if node['type'] == 'gateway':
                    network_edges.append({'from': node['id'], 'to': somesite})
            except Exception:
                pass

    edges = [dict(node) for node in network_edges]

    payload = {'nodes': nodes, 'groupnodes': groupnodes, 'edges': edges}
    return Response(json.dumps(payload), status=201, mimetype='application/json')


""" @app.route('/testjson', methods=['GET'])
def get_json():
    SITE = 'SUNNY SITE'
    RETRIEVE_FAZ = True
    RETRIEVE_INFRA = True
    GROUP_BY_ROUTING_DOMAIN = True

    network_nodes = query_ib9_network_nodes_from_site(SITE)
    if RETRIEVE_FAZ:
        faz_nodes = query_ib9_faz_nodes_from_site(SITE)
        network_nodes.extend(faz_nodes)

    if RETRIEVE_INFRA:
        infra_nodes = query_ib9_infra_nodes_from_site(SITE)
        network_nodes.extend(infra_nodes)

    nodes = [dict(node) for node in network_nodes]

    if GROUP_BY_ROUTING_DOMAIN:
        rd_groupnodes = query_ib9_groupnodes_from_site(SITE)
        if RETRIEVE_INFRA:
            rd_groupnodes.append({"id": "infra"})
        groupnodes = [dict(groupnode) for groupnode in rd_groupnodes]
    else:
        groupnodes = {}

    network_edges = query_ib9_network_edges_from_site(SITE)
    if RETRIEVE_FAZ:
        faz_edges = query_ib9_faz_edges_from_site(SITE)
        network_edges.extend(faz_edges)

    if RETRIEVE_INFRA:
        infra_edges = query_ib9_infra_edges_from_site(SITE)
        network_edges.extend(infra_edges)

    edges = [dict(node) for node in network_edges]

    payload = {'nodes': nodes, 'groupnodes': groupnodes, 'edges': edges}
    return Response(json.dumps(payload), status=201, mimetype='application/json') """


@app.route('/graphs/sites', methods=['GET'])
def get_landing():
    sitename = "RAINY SITE"
    return render_template('landing_graphs_sites.html', preset_sitename=sitename)


@app.errorhandler(404)
def error404(error):
    return send_from_directory('static', '404.html'), 404


@app.route('/favicon.ico', methods=['GET'])
def get_favicon():
    return send_from_directory('static', 'favicon.ico', mimetype='image/vnd.microsoft.icon')


# Note: Flask automatically serves /static/css/*, /static/images/*, and /static/js/*
# from the 'static' folder, so manual routes for those are not needed.


if __name__ == '__main__':
    app.run(
        host=server_host,
        port=server_port,
        debug=server_debugger,
        use_reloader=server_reloader
    )
