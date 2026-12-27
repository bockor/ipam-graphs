import sqlite3
from configparser import ConfigParser

#Read Config File
parser = ConfigParser()
parser.read('config.ini')
db_ib9 = parser.get('DEFAULT','ib9')
db_asknra = parser.get('DEFAULT', 'asknra')


def get_db_connection(some_db, row_factory=True):
    conn = sqlite3.connect(some_db)
    if row_factory:
      conn.row_factory = sqlite3.Row
    return conn

# ###########   SQLz for yEd-SiteInventory.py START   ###########

def query_asknra_search_sites(some_pattern):
    connie = get_db_connection(db_asknra, False)
    c = connie.cursor()
    c.execute("""
      SELECT
        fullname
      FROM
        site
      WHERE
        fullname LIKE ?
    """, ('%'+some_pattern+'%',))
    data_suggestions = [ row[0] for row in c.fetchall() ]
    connie.close()
    return data_suggestions


import sqlite3

def query_ib9_network_nodes_from_site(site):
    connie = get_db_connection(db_ib9)
    c = connie.cursor()

    # 1. Attach asknra database in a separate execute() call
    try:
        c.execute("ATTACH DATABASE ? AS a;", (db_asknra,))
    except sqlite3.OperationalError as e:
        if "already in use" not in str(e):
            raise

    # 2. Run the SELECT query (using table alias 'l' instead of 'a.locid.Description')
    c.execute("""
        SELECT
            network AS id,
            'network' AS type,
            secdom,
            routing_domain,
            comment
        FROM
            ib9_net
        WHERE
            site = ?
            AND is_container = 0

        UNION

        SELECT DISTINCT
            CASE
                WHEN Gateway IS NULL THEN 'NO_Gateway_found'
                ELSE Gateway
            END AS id,
            'gateway' AS type,
            CASE
                WHEN Gateway IS NULL THEN ''
                ELSE secdom
            END AS secdom,
            '' AS routing_domain,
            l.Description AS comment 
        FROM
            ib9_net
        LEFT JOIN a.locid AS l
            ON ib9_net.Gateway = l.Locid
        WHERE
            site = ?
            AND is_container = 0
    """, (site, site))

    data_nodes = c.fetchall()
    connie.close()
    return data_nodes


def query_ib9_groupnodes_from_site(site):
    connie = get_db_connection(db_ib9)
    c = connie.cursor()
    c.execute("""
      SELECT  DISTINCT 
        routing_domain AS 'id' 
      FROM ib9_net
      WHERE
        site = ?
	      AND
	      is_container = 0;
        """, (site,))
    data_groupnodes = c.fetchall()
    connie.close()
    return data_groupnodes

def query_ib9_network_edges_from_site(site):
    connie = get_db_connection(db_ib9)
    c = connie.cursor()
    c.execute("""
        SELECT
          network AS 'from',
                CASE
            WHEN Gateway is NULL THEN 'NO_Gateway_found'
            ELSE Gateway
          END AS 'to'
        FROM
          ib9_net
        WHERE
          site = ?
          AND
          is_container = 0
        """, (site,))
    data_edges = c.fetchall()
    connie.close()
    return data_edges

def query_ib9_faz_nodes_from_site(site):
    connie = get_db_connection(db_ib9)
    c = connie.cursor()
    c.execute("""
        SELECT 
          faz.ipv4addr AS id,
          'faz' AS type,
          faz.NAME, 
          faz.comment,
          network.secdom,
          network.routing_domain
        FROM 
          ib9_faz AS faz
        JOIN ib9_net AS network ON faz.networkrefid = network.networkid 
        WHERE 
          network.site = ?
          AND
          is_container = 0
        """, (site,))
    data_faz = c.fetchall()
    connie.close()
    return data_faz

def query_ib9_faz_edges_from_site(site): 
    connie = get_db_connection(db_ib9)
    c = connie.cursor()
    c.execute("""
      SELECT 
        faz.ipv4addr AS 'from',
        network.network AS 'to'
      FROM 
        ib9_faz AS faz
      JOIN ib9_net AS network ON faz.networkrefid = network.networkid 
      WHERE 
        network.site = ?
        AND
        is_container = 0
        """, (site,))
    data_edges= c.fetchall()
    connie.close()
    return data_edges

def query_ib9_infra_nodes_from_site(site):
    connie = get_db_connection(db_ib9)
    c = connie.cursor()
    c.execute("""
      WITH
        tcegw AS (
          SELECT
            DISTINCT Gateway
          FROM
            ib9_net
          WHERE
            site = ?
            AND is_container = 0
        )
      select
        network AS 'id',
        'infra' AS 'type',
        secdom,
        'infra' AS routing_domain,
        comment
      from
        ib9_net
      where
        gateway in tcegw
        and site is NULL
        and network not like '%/32'
        """, (site,))
    data_infra= c.fetchall()
    connie.close()
    return data_infra     

def query_ib9_infra_edges_from_site(site):
    connie = get_db_connection(db_ib9)
    c = connie.cursor()
    c.execute("""
      WITH
        tcegw AS (
          SELECT
            DISTINCT Gateway
          FROM
            ib9_net
          WHERE
            site = ?
            AND is_container = 0
        )
      select
        gateway as 'from',
        network AS 'to'
      from
        ib9_net
      where
        gateway in tcegw
        and site is NULL
        and network not like '%/32'
        """, (site,))
    data_infra= c.fetchall()
    connie.close()
    return data_infra

####

def query_ib9_netz_from_site(site):
    connie = get_db_connection(db_ib9)
    c = connie.cursor()
    c.execute("""
        SELECT 
          network,
          secdom,
          gateway,
          comment
        FROM 
          ib9_net 
        WHERE 
          site = ?
        """, (site,))
    data_netz = c.fetchall()
    connie.close()
    return data_netz

def query_ib9_faz_from_net(net):
    connie = get_db_connection(db_ib9)
    c = connie.cursor()
    c.execute("""
      SELECT
        ib9_faz.ipv4addr,
       ib9_faz.name,
       ib9_faz.comment
      FROM ib9_faz
       JOIN ib9_net
         ON ib9_faz.networkrefid = ib9_net.networkid
      WHERE ib9_net.network = ?
        """, (net,))
    data_faz = c.fetchall()
    connie.close()
    return data_faz

def query_ib9_gatewayz_from_site(site):
    connie = get_db_connection(db_ib9)
    c = connie.cursor()
    c.execute("""
        SELECT DISTINCT
          gateway,
          secdom,
        FROM 
          ib9_net 
        WHERE 
          site = ?
        """, (site,))
    data_gatewayz = c.fetchall()
    connie.close()
    return data_gatewayz
