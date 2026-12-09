-- Page 1 (and on v14 a "Welcome" element) is created by "typo3 setup". Page 1 is written to score well, page 2 deliberately scores poorly.

UPDATE pages SET
    title = 'Herbal tea',
    seo_title = 'Herbal tea: a beginner''s guide to brewing herbal tea',
    description = 'Learn how to choose, brew and store herbal tea. This herbal tea guide covers the best herbs, water temperature and steeping times.',
    tx_yoastseo_focuskeyword = 'herbal tea'
WHERE uid = 1;

INSERT INTO pages (uid, pid, sorting, doktype, title, slug, description, tx_yoastseo_focuskeyword) VALUES
    (2, 1, 256, 1, 'About', '/about', '', 'organic coffee');

DELETE FROM tt_content;

INSERT INTO tt_content (pid, sorting, colPos, CType, header, header_layout, bodytext) VALUES
(1, 256, 0, 'text', 'Herbal tea for beginners', 1,
'<p>Herbal tea is a warm drink made from dried flowers, leaves, seeds or roots. Unlike black or green tea, most herbal tea contains no caffeine. That makes it a good choice in the evening. In this guide you learn how to pick herbs, how to brew them and how to store them.</p>
<p>You do not need special tools. A kettle, a mug and a small strainer are enough. Start with one herb at a time, so you learn what each one tastes like. Later you can mix them.</p>'),
(1, 512, 0, 'text', 'Choosing your herbal tea', 2,
'<p>Peppermint, chamomile and rooibos are easy herbs to start with. Peppermint tastes fresh and helps after a heavy meal. Chamomile is mild and slightly sweet. Rooibos comes from South Africa and has a nutty flavour.</p>
<ul><li>Peppermint: fresh and strong</li><li>Chamomile: mild and floral</li><li>Rooibos: sweet and nutty</li><li>Ginger: spicy and warming</li></ul>
<p>Buy loose herbs from a shop that sells a lot of them, so the stock is fresh. Smell the herbs before you buy. Good herbal tea smells strong as soon as you open the bag.</p>'),
(1, 768, 0, 'text', 'How to brew herbal tea', 2,
'<p>Bring fresh water to the boil. Most herbal tea needs water at full boil, because the hard parts of the plant release their flavour slowly. Use one teaspoon of dried herbs per cup.</p>
<p>Steep the herbs for five to seven minutes. Roots such as ginger can steep for ten minutes. Taste the tea now and then. If it gets bitter, use less herbs or a shorter time next time.</p>
<p>Read more about steeping times on <a href="https://en.wikipedia.org/wiki/Herbal_tea">Wikipedia</a>, or <a href="t3://page?uid=2">learn about our shop</a>.</p>'),
(1, 1024, 0, 'text', 'Storing herbal tea', 2,
'<p>Keep your herbal tea in a dry, dark place. A tin or a glass jar with a tight lid works best. Light, air and moisture make the herbs lose their taste.</p>
<p>Most dried herbs stay fresh for about a year. Write the date on the jar when you fill it. Then you always know which herbal tea to use first.</p>'),
(2, 256, 0, 'text', 'Welcome', 0,
'<p>Our company, which was founded many years ago by a group of people who were all very passionate about the products that were being sold in the many shops that were visited by them during the long travels that were undertaken by them across a number of different countries, is a company that is dedicated to quality.</p>
<p>The products were selected by experts. Mistakes were made, but lessons were learned and improvements were implemented by the team.</p>');
