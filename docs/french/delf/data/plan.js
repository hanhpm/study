PLAN = [
  { from: '2026-12-23', to: '2027-01-16', lv: 'A1', name: 'Giai đoạn 1: A1, mỗi ngày một màn', mins: '20–25 phút mỗi ngày', note: 'Làm màn hôm nay trên bản đồ. Cuối tuần làm thêm vài bài trong PDF bài tập trên lớp.',
    days: [['sounds'], ['daily'], ['sounds'], ['daily'], ['sounds'], ['daily'], ['taxi']] },
  { from: '2027-01-17', to: '2027-03-20', lv: 'A2', name: 'Giai đoạn 2: A2 chạy song song IELTS', mins: '25–30 phút mỗi ngày', note: 'IELTS là việc chính. Một ngày màn mới, một ngày ôn. Ngày nào quá tải thì chỉ làm phần ôn.',
    days: [['daily'], ['taxi'], ['daily'], ['taxi'], ['daily'], ['taxi', 'verbs'], ['review']] },
  { from: '2027-03-21', to: '2027-04-30', lv: 'B1', name: 'Giai đoạn 3: xong các màn B1', mins: '75–90 phút mỗi ngày', note: 'Thi IELTS xong, tiếng Pháp thành việc chính. Đi hết bản đồ B1, học nốt Taxi 1 và làm một đề A2.',
    days: [['daily', 'taxi'], ['daily', 'taxi'], ['daily', 'verbs', 'listen'], ['daily', 'taxi'], ['daily', 'taxi'], ['daily', 'taxi', 'pe'], ['mock']] },
  { from: '2027-05-01', to: '2027-07-31', lv: 'A2', name: 'Giai đoạn 4: làm chắc A2 bằng Taxi 2', mins: '90 phút mỗi ngày', note: 'Học Taxi 2, mỗi tuần ba bài, để lấp chỗ hổng trước khi luyện B1 dài hơi. Từ tháng 5 nên có người nói chuyện cùng ít nhất mỗi tuần một buổi.',
    days: [['daily', 'taxi'], ['daily', 'listen', 'verbs'], ['daily', 'taxi'], ['daily', 'po'], ['daily', 'taxi'], ['daily', 'pe'], ['mock']] },
  { from: '2027-08-01', to: '2027-10-17', lv: 'B1', name: 'Giai đoạn 5: B1', mins: '2 giờ mỗi ngày', note: 'Hai cuốn Taxi dừng ở A2, nên giai đoạn này dựa vào trang web, nguồn nghe đọc thật và một sách luyện DELF B1. Nên học thêm lớp hoặc gia sư cho phần viết và nói.',
    days: [['daily', 'listen', 'pe'], ['daily', 'verbs', 'read'], ['daily', 'listen', 'po'], ['daily', 'read', 'verbs'], ['daily', 'listen', 'pe'], ['mock'], ['official', 'review']] },
  { from: '2027-10-18', to: '2027-12-31', lv: 'B1', name: 'Giai đoạn 6: thi thử', mins: '2–2,5 giờ mỗi ngày', note: 'Làm đề đúng giờ, rồi quay lại ôn kỹ năng thấp điểm nhất. Nhắm từ 60/100 ở đề B1.',
    days: [['daily', 'official'], ['daily', 'pe'], ['daily', 'official'], ['daily', 'po'], ['daily', 'official'], ['mock'], ['review']] },
];

TAXI = [
  { n: 1, lv: 'A1', shift: 1, open: [13, 23, 33, 45, 55, 65, 77, 87, 97],
    units: ['Rencontres', 'Portraits', 'Ça se trouve où ?', 'Au rythme du temps', 'La vie de tous les jours', 'Vivre avec les autres', 'Un peu, beaucoup, passionnément…', 'Tout le monde en parle', 'On verra bien !'],
    lessons: ['Bienvenue !|chào hỏi, hỏi tên', 'Qui est-ce ?|nhận diện một người', 'Ça va bien ?|hỏi tuổi, địa chỉ, số điện thoại', 'correspond@nce.com|nói về sở thích', 'Trouvez l’objet|gọi tên và chỉ vị trí đồ vật', 'Portrait-robot|sở hữu, màu sắc', 'Shopping|tả đồ vật, hỏi giá', 'Le coin des artistes|chỉ vị trí người', 'Appartement à louer|tả căn hộ', 'C’est par où ?|hỏi đường, phương tiện', 'Bon voyage !|địa điểm trên bản đồ, lời khuyên', 'Marseille|tả một thành phố', 'Un aller simple|giờ, ngày, hỏi lịch sự', 'À Londres|hỏi nghề nghiệp', 'Le dimanche matin|hoạt động quen thuộc', 'Une journée avec Laure Manaudou|một ngày của tôi', 'On fait des crêpes ?|ăn uống, số lượng', 'Il est comment ?|kể việc đã qua', 'Chère Léa…|viết bưu thiếp', 'Les fêtes|ngày lễ', 'C’est interdit !|xin phép, cấm', 'Petites annonces|khả năng, ý muốn, bắt buộc', 'Qu’est-ce qu’on lui offre ?|đề nghị, chấp nhận, từ chối', 'Le candidat idéal…|phỏng vấn, lời khuyên', 'Enquête|sở thích, mức độ', 'Quitter Paris|hỏi và nêu ý kiến', 'Vivement les vacances !|kỳ nghỉ', 'Les Français en vacances|sở thích du lịch', 'Enfant de la ville|kỷ niệm, thói quen cũ', 'Fait divers|kể một sự việc', 'Ma première histoire d’amour|trình tự thời gian, mục đích', 'La 2CV… et autres symboles !|biểu tượng nước Pháp', 'Beau fixe|thời tiết, dự đoán', 'Projets d’avenir|dự định', 'Envie de changement|điều kiện', 'Le pain, mangez-en !|giả thiết'] },
  { n: 2, lv: 'A2', shift: 2, open: [11, 21, 31, 43, 53, 63, 75, 85, 95],
    units: ['Un air de famille', 'La vie des autres', 'C’est bien, chez vous !', 'Parcours santé', 'Allez ! Au travail !', 'Temps libre', 'L’air du temps', 'Bon voyage', 'Vous voulez mon avis ?'],
    lessons: ['Je me présente…|giới thiệu trang trọng', 'De mère en fille|gia đình', 'Blog|hoạt động, tần suất', 'Une famille en or|tổng kết', 'Parisiens, qui êtes-vous ?|tả ngoại hình', 'Question de mode|quần áo, phong cách', 'Une minute pour un projet|mong muốn, đề nghị lịch sự', 'Les ados|tổng kết', 'Le logement idéal|nhà ở', 'À bicyclette|so sánh', 'Destination soleil|so sánh nhất', 'Choix de vie|tổng kết', 'De bonnes résolutions|điều kiện', 'Manger mieux, bouger plus|ăn uống, vận động', 'Demain, j’arrête…|khuyên, bắt buộc', 'La journée du sport|tổng kết', 'Au chômage|kể sự việc trong quá khứ', 'À mi-temps|việc bán thời gian', 'Souvenirs d’école|kỷ niệm', 'Les études à l’étranger|tổng kết', 'Internet et vous|mô tả hoạt động', 'À chacun son café|giải thích lựa chọn', 'Week-end|trình bày dự định', 'La fête des voisins|tổng kết', 'La télé de demain|dự đoán', 'Allô ! Tu es où ?|trình tự thời gian', 'Situation de crise|hệ quả', 'Presse magazine|tổng kết', 'Ailleurs|động cơ du lịch', 'Souvenir de voyage|kể chuyến đi', 'Album photos|kỷ niệm', 'La poésie des villes|tổng kết', 'C’est quoi le bonheur ?|tường thuật lời nói', 'À voté !|phản đối, nhượng bộ', 'Votre avis nous intéresse|mong muốn, nghi ngờ', 'Questions de valeurs|tổng kết'] },
];

SOUNDS = [
  ['Phụ âm cuối thường câm', '-s, -t, -d, -x, -p, -z ở cuối từ không đọc. Thường chỉ đọc -c, -r, -f, -l. Đuôi -er của động từ đọc là “ê”.', ['petit', 'grand', 'prix', 'sac', 'parler', 'avec']],
  ['e, é, è, ê', 'é gần “ê”. è và ê gần “e”. e không dấu đọc rất nhẹ như “ơ”, hoặc câm khi ở cuối từ.', ['été', 'père', 'fête', 'petit', 'table']],
  ['u và ou', 'ou đọc như “u”. Chữ u thì tròn môi như “u” nhưng lưỡi đặt như “i”, gần “uy” đọc liền một âm.', ['rue', 'jupe', 'rouge', 'jour', 'sur', 'sous']],
  ['eu, œu', 'Gần “ơ” tròn môi.', ['bleu', 'jeudi', 'heure', 'sœur', 'fleur']],
  ['on, om', 'Gần “ông” nhưng không khép miệng, hơi ra đường mũi.', ['bon', 'maison', 'nom', 'montre']],
  ['an, am, en, em', 'Gần “ăng/oong” đọc ra mũi, miệng mở, không có âm “ng” ở cuối.', ['enfant', 'temps', 'chambre', 'grand']],
  ['in, ain, ein, un', 'Gần “anh/ăng” đọc ra mũi, môi dẹt.', ['matin', 'pain', 'train', 'lundi', 'main']],
  ['r', 'Rung ở cổ họng, gần “kh” nhẹ và có tiếng. Không cuộn lưỡi.', ['rue', 'rouge', 'frère', 'merci', 'bonjour']],
  ['ch, j, g', 'ch như “s” uốn lưỡi (sách). j và g (trước e, i) cũng vị trí đó nhưng rung cổ họng.', ['chat', 'chaise', 'jour', 'manger', 'gentil']],
  ['oi, ai, au, eau', 'oi đọc “oa”. ai đọc “e”. au và eau đọc “ô”.', ['voiture', 'noir', 'maison', 'eau', 'beau', 'gauche']],
  ['ill, gn', 'ill thường đọc như “i-y”. gn như “nh”.', ['fille', 'famille', 'travail', 'montagne', 'champignon']],
  ['c, ç, s, h', 'c trước e, i và ç đọc “x”. s giữa hai nguyên âm đọc “dờ” rung (như z tiếng Anh). h luôn câm.', ['cinéma', 'français', 'maison', 'homme', 'hôtel']],
  ['Nối âm (liaison)', 'Phụ âm cuối câm được đọc lên khi từ sau bắt đầu bằng nguyên âm: les amis → “lê-da-mi”, vous avez → “vu-da-vê”. Loa bên dưới đọc kèm “un”, nghe âm “n” nối sang từ sau.', ['élève', 'enfant', 'étage']],
];

SOURCES = [
  ['Đề mẫu chính thức DELF (France Éducation international)', [
    ['Đề mẫu A1, có audio', 'https://www.france-education-international.fr/diplome/delf-tout-public/niveau-a1/exemples-sujets', 'Làm cuối giai đoạn 3.'],
    ['Đề mẫu A2, có audio', 'https://www.france-education-international.fr/diplome/delf-tout-public/niveau-a2/exemples-sujets', 'Làm cuối giai đoạn 4.'],
    ['Đề mẫu B1, có audio', 'https://www.france-education-international.fr/diplome/delf-tout-public/niveau-b1/exemples-sujets', 'Để dành cho tháng 10 và 11.'],
  ]],
  ['Nghe và đọc miễn phí', [
    ['TV5MONDE Apprendre le français', 'https://apprendre.tv5monde.com/fr', 'Video có bài tập, chia theo A1, A2, B1. Dùng từ giai đoạn 3.'],
    ['RFI Français facile', 'https://francaisfacile.rfi.fr/fr/', 'Bản tin tiếng Pháp dễ có lời. Dùng từ A2, rất hợp cho B1.'],
    ['Français interactif (Đại học Texas)', 'https://laits.utexas.edu/fi/', 'Giáo trình mở có video và âm thanh. Giải thích bằng tiếng Anh, hợp để học kèm IELTS.'],
    ['Tex’s French Grammar', 'https://laits.utexas.edu/tex/gr/', 'Tra ngữ pháp, giải thích bằng tiếng Anh.']]],
];
