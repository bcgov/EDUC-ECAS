# Routes and certificates

Only **prod** uses a custom SSL certificate (`workwitheducation.gov.bc.ca` and `www.`). The prod workflow deploys
`templates/ecas-frontend/frontend-tls.dc.yaml`, which builds those routes from the `CA_CERT`, `CERT` and `PRIV_KEY`
secrets in the `prod` GitHub environment.

Dev and test deploy `templates/ecas-frontend/frontend.dc.yaml`, which only has the default OpenShift route
(`ecas-frontend-<namespace>.apps.silver.devops.gov.bc.ca`) using the cluster wildcard certificate. No certificate
purchase or renewal is needed for those environments. The Keycloak client for each environment must list that
environment's frontend host in its valid redirect URIs.

# Instructions to install SSL certificate (prod)
1. Create Secret

* Run the following OC command:

oc -n pvpywj-prod create secret generic workwitheducation.gov.bc.ca-ssl.2020 \
 --from-file=private-key=workwitheducation-gov-bc-ca.key \
 --from-file=certificate=workwitheducation.gov.bc.ca.txt \
 --from-file=csr=workwitheducation-gov-bc-ca.csr \
 --from-file=ca-chain-certificate=L1K-for-certs.txt \
 --from-file=ca-root-certifcate=L1K-root-for-certs.txt
 
2. Create Front-End Route - External Traffic

Use the following settings:

* TLS Termination: Edge
* Insecure Traffic: Redirect

| Route field    | Created secret          | Source file                      |
| -------------- | ----------------------- |--------------------------------- |
| Certificate    | certificate             | cworkwitheducation-gov-bc-ca.txt | 
| Private Key    | private-key             | workwitheducation-gov-bc-ca.key  | 
| CA Certificate | ca-chain-certificate    | L1K-for-certs.txt                | 


3. Verify SSO (Keycloak) client redirect URIs include the route hosts

# Deploying

The GitHub Actions workflows deploy using the `*.dc.yaml` templates (Deployments) and `update-configmap.sh`. See the Deploying section in the [main README](../README.md#deploying).
