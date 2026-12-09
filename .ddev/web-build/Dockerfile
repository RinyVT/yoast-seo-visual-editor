ARG BASE_IMAGE
FROM $BASE_IMAGE

RUN cat > /var/www/html/index.html <<'HTML'
<html><body>
<h1>EXT:yoast_seo_visual_editor Dev Environments</h1>
<ul>
<li>TYPO3 13.4: <a href="https://v13.yoast-seo-ve.ddev.site/">Frontend</a> | <a href="https://v13.yoast-seo-ve.ddev.site/typo3/">Backend</a></li>
<li>TYPO3 14.3: <a href="https://v14.yoast-seo-ve.ddev.site/">Frontend</a> | <a href="https://v14.yoast-seo-ve.ddev.site/typo3/">Backend</a></li>
</ul>
<p>Backend user <code>admin</code>, password <code>Password:joh316</code> (also Install Tool)</p>
</body></html>
HTML

ARG uid
ARG gid
RUN chown -R $uid:$gid /var/www/html
