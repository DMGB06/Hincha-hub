begin;

-- ============================================================
-- v14: expansión de contenido Solo
-- either_or_questions: +90 ítems (eo11–eo100) → objetivo 100
-- content_mito_verdad: +90 ítems (mv11–mv100) → objetivo 100
-- Distribución por tabla: 36 facil / 36 medio / 18 dificil
-- ============================================================

-- ---------- Este o Aquel: fácil (36) ----------
insert into public.either_or_questions (id, prompt, option_a, option_b, correct, fact_note, difficulty)
values
  ('eo11', '¿Quién ganó más Balones de Oro?', 'Cristiano Ronaldo', 'Messi', 'B', 'Messi ganó 8; Cristiano, 5.', 'facil'),
  ('eo12', '¿Qué selección ganó el Mundial 2022?', 'Argentina', 'Francia', 'A', 'Argentina ganó por penales tras el 3-3.', 'facil'),
  ('eo13', '¿Qué club tiene más Champions League?', 'Barcelona', 'Real Madrid', 'B', 'El Madrid suma 15 hasta 2024; el Barça, 5.', 'facil'),
  ('eo14', '¿Qué selección ganó el Mundial 2014?', 'Alemania', 'Argentina', 'A', 'Alemania ganó 1-0 la final en el Maracaná.', 'facil'),
  ('eo15', '¿Dónde nació Cristiano Ronaldo?', 'Lisboa', 'Madeira', 'B', 'Nació en Funchal, isla de Madeira.', 'facil'),
  ('eo16', '¿Qué selección tiene más Copas América?', 'Argentina', 'Brasil', 'A', 'Argentina llegó a 16 en 2024; Brasil tiene 9.', 'facil'),
  ('eo17', '¿Con cuántos jugadores por equipo arranca un partido?', '10', '11', 'B', null, 'facil'),
  ('eo18', '¿Qué club juega de local en La Bombonera?', 'Boca Juniors', 'River Plate', 'A', null, 'facil'),
  ('eo19', '¿Qué club juega en el Monumental de Núñez?', 'Racing Club', 'River Plate', 'B', null, 'facil'),
  ('eo20', '¿En qué país se jugó el Mundial 2022?', 'Qatar', 'Rusia', 'A', 'Rusia fue sede en 2018.', 'facil'),
  ('eo21', '¿Qué selección ganó la Eurocopa 2024?', 'Inglaterra', 'España', 'B', 'España venció 2-1 a Inglaterra en la final.', 'facil'),
  ('eo22', '¿Qué selección tiene más Mundiales?', 'Brasil', 'Alemania', 'A', 'Brasil tiene 5; Alemania, 4.', 'facil'),
  ('eo23', '¿Cuánto dura cada tiempo reglamentario?', '40 minutos', '45 minutos', 'B', null, 'facil'),
  ('eo24', '¿Qué tarjeta significa expulsión directa?', 'Roja', 'Amarilla', 'A', null, 'facil'),
  ('eo25', '¿En qué ciudad juega el Liverpool FC?', 'Londres', 'Liverpool', 'B', null, 'facil'),
  ('eo26', '¿Qué país organizó el Mundial 2014?', 'Brasil', 'Argentina', 'A', null, 'facil'),
  ('eo27', '¿Quién es el máximo goleador histórico de la selección argentina?', 'Batistuta', 'Messi', 'B', 'Messi superó a Batistuta en 2016.', 'facil'),
  ('eo28', '¿Quién es el máximo goleador histórico de Portugal?', 'Cristiano Ronaldo', 'Eusébio', 'A', null, 'facil'),
  ('eo29', '¿Qué club es apodado «el Merengue»?', 'Atlético de Madrid', 'Real Madrid', 'B', null, 'facil'),
  ('eo30', '¿En qué liga juega el Bayern Múnich?', 'Bundesliga', 'Premier League', 'A', null, 'facil'),
  ('eo31', '¿Qué selección es «la Canarinha»?', 'Colombia', 'Brasil', 'B', null, 'facil'),
  ('eo32', '¿Quién fue arquero?', 'Buffon', 'Ronaldinho', 'A', 'Buffon atajó más de 25 años al máximo nivel.', 'facil'),
  ('eo33', '¿Dónde nació Neymar?', 'Portugal', 'Brasil', 'B', 'Nació en Mogi das Cruzes, Brasil.', 'facil'),
  ('eo34', '¿Qué selección ganó el Mundial 2010?', 'España', 'Países Bajos', 'A', 'España ganó 1-0 la final en Johannesburgo.', 'facil'),
  ('eo35', '¿Qué mide más en una cancha reglamentaria?', 'El ancho', 'El largo', 'B', null, 'facil'),
  ('eo36', '¿Qué se patea desde la esquina de la cancha?', 'El córner', 'El penal', 'A', 'El penal se ejecuta desde los 11 metros.', 'facil'),
  ('eo37', '¿Qué selección perdió la final del Mundial 2022?', 'Brasil', 'Francia', 'B', null, 'facil'),
  ('eo38', '¿Qué torneo corona al campeón de clubes de Sudamérica?', 'Copa Libertadores', 'Eurocopa', 'A', 'La Eurocopa es de selecciones europeas.', 'facil'),
  ('eo39', '¿Quién puede usar las manos dentro de su propia área?', 'El delantero', 'El arquero', 'B', null, 'facil'),
  ('eo40', '¿Qué selección ganó la Copa América 2024?', 'Argentina', 'Colombia', 'A', 'Argentina ganó 1-0 la final con gol de Lautaro.', 'facil'),
  ('eo41', '¿En qué país se juega la Premier League?', 'Italia', 'Inglaterra', 'B', null, 'facil'),
  ('eo42', '¿Quién ganó el Balón de Oro 2023?', 'Messi', 'Haaland', 'A', 'Fue el octavo de Messi.', 'facil'),
  ('eo43', '¿En qué Mundial fue campeón Maradona?', 'Italia 1990', 'México 1986', 'B', 'En Italia 90 fue subcampeón.', 'facil'),
  ('eo44', '¿Cuántos Mundiales ganó Italia?', '4', '2', 'A', '1934, 1938, 1982 y 2006.', 'facil'),
  ('eo45', '¿Quién es apodado «O Rei»?', 'Romário', 'Pelé', 'B', null, 'facil'),
  ('eo46', '¿Qué club catalán es conocido como «el Barça»?', 'FC Barcelona', 'Espanyol', 'A', null, 'facil')
on conflict (id) do nothing;

-- ---------- Este o Aquel: medio (36) ----------
insert into public.either_or_questions (id, prompt, option_a, option_b, correct, fact_note, difficulty)
values
  ('eo47', '¿Qué club argentino se fundó antes?', 'River Plate', 'Boca Juniors', 'A', 'River se fundó en 1901; Boca, en 1905.', 'medio'),
  ('eo48', '¿Quién tiene más goles en la historia de los Mundiales?', 'Ronaldo Nazário', 'Miroslav Klose', 'B', 'Klose marcó 16; Ronaldo, 15.', 'medio'),
  ('eo49', '¿Qué selección ganó la primera Eurocopa en 1960?', 'Unión Soviética', 'España', 'A', 'La URSS venció a Yugoslavia; España ganó en 1964.', 'medio'),
  ('eo50', '¿Qué club tiene más Copas Libertadores?', 'Peñarol', 'Independiente', 'B', 'Independiente ganó 7; Peñarol, 5.', 'medio'),
  ('eo51', '¿Quién marcó 13 goles en un solo Mundial (1958)?', 'Just Fontaine', 'Gerd Müller', 'A', 'Récord que sigue vigente.', 'medio'),
  ('eo52', '¿Qué club inglés tiene más Copas de Europa/Champions?', 'Manchester United', 'Liverpool', 'B', 'Liverpool ganó 6; el United, 3.', 'medio'),
  ('eo53', '¿Qué selección perdió las finales de 1974 y 1978?', 'Países Bajos', 'Polonia', 'A', 'Cayó ante Alemania y Argentina.', 'medio'),
  ('eo54', '¿Quién es el máximo goleador histórico del Real Madrid?', 'Raúl', 'Cristiano Ronaldo', 'B', 'Cristiano marcó 450 goles; Raúl, 323.', 'medio'),
  ('eo55', '¿Quién es el máximo goleador histórico del Barcelona?', 'Messi', 'Kubala', 'A', 'Messi marcó 672 goles oficiales en el club.', 'medio'),
  ('eo56', '¿Qué país organizó el primer Mundial en 1930?', 'Italia', 'Uruguay', 'B', 'Italia organizó el segundo, en 1934.', 'medio'),
  ('eo57', '¿Qué arquero fue campeón del mundo en Qatar 2022?', 'Emiliano Martínez', 'Hugo Lloris', 'A', 'El «Dibu» además ganó el Guante de Oro.', 'medio'),
  ('eo58', '¿Quién ganó más Champions como jugador?', 'Messi', 'Cristiano Ronaldo', 'B', 'Cristiano ganó 5; Messi, 4.', 'medio'),
  ('eo59', '¿Qué club italiano tiene más Scudettos?', 'Juventus', 'Milan', 'A', null, 'medio'),
  ('eo60', '¿Qué selección africana ganó el oro olímpico en Atlanta 1996?', 'Ghana', 'Nigeria', 'B', 'Nigeria venció a Argentina en la final.', 'medio'),
  ('eo61', '¿Qué club ganó la primera Copa Libertadores en 1960?', 'Peñarol', 'Santos', 'A', 'El Santos de Pelé la ganó en 1962 y 1963.', 'medio'),
  ('eo62', '¿Qué club tiene más Ligas españolas?', 'Barcelona', 'Real Madrid', 'B', 'El Madrid suma 36 hasta 2024; el Barça, 27.', 'medio'),
  ('eo63', '¿Quién marcó dos goles de cabeza en la final de Francia 98?', 'Zidane', 'Henry', 'A', 'Francia goleó 3-0 a Brasil.', 'medio'),
  ('eo64', '¿Quién es el máximo goleador histórico de la Bundesliga?', 'Lewandowski', 'Gerd Müller', 'B', 'Müller marcó 365 goles en la Bundesliga.', 'medio'),
  ('eo65', '¿Qué club suma más títulos entre Intercontinental y Mundial de Clubes?', 'Real Madrid', 'Boca Juniors', 'A', 'El Madrid suma 8 hasta 2024; Boca, 3.', 'medio'),
  ('eo66', '¿Quién es el máximo goleador histórico de la Premier League?', 'Harry Kane', 'Alan Shearer', 'B', 'Shearer marcó 260 goles.', 'medio'),
  ('eo67', '¿Qué selección ganó el Mundial 1966?', 'Inglaterra', 'Alemania', 'A', 'Inglaterra ganó 4-2 la final en Wembley.', 'medio'),
  ('eo68', '¿Qué club italiano se fundó antes?', 'Genoa', 'Juventus', 'A', 'El Genoa se fundó en 1893; la Juve, en 1897.', 'medio'),
  ('eo69', '¿Quién tiene más partidos con la selección argentina?', 'Mascherano', 'Messi', 'B', 'Messi superó a Mascherano en 2021.', 'medio'),
  ('eo70', '¿Qué copa nacional es más antigua?', 'FA Cup', 'Copa del Rey', 'A', 'La FA Cup nació en 1871; la Copa del Rey, en 1903.', 'medio'),
  ('eo71', '¿Qué selección ganó la Copa América 2019?', 'Perú', 'Brasil', 'B', 'Brasil venció 3-1 a Perú en el Maracaná.', 'medio'),
  ('eo72', '¿Qué selección perdió la final del Mundial 2010?', 'Alemania', 'Países Bajos', 'B', 'España ganó 1-0 con gol en el alargue.', 'medio'),
  ('eo73', '¿Qué club ganó la Premier League 2003-04 invicto?', 'Chelsea', 'Arsenal', 'B', 'Los «Invencibles» de Wenger.', 'medio'),
  ('eo74', '¿Quién ganó el Botín de Oro del Mundial 2022?', 'Mbappé', 'Messi', 'A', 'Mbappé marcó 8 goles; Messi, 7.', 'medio'),
  ('eo75', '¿Qué club uruguayo tiene más Libertadores?', 'Nacional', 'Peñarol', 'B', 'Peñarol ganó 5; Nacional, 3.', 'medio'),
  ('eo76', '¿Qué selección tiene más Eurocopas?', 'España', 'Alemania', 'A', 'España llegó a 4 en 2024; Alemania tiene 3.', 'medio'),
  ('eo77', '¿Quién fue el primer jugador en disputar 5 Mundiales?', 'Pelé', 'Antonio Carbajal', 'B', 'El arquero mexicano jugó de 1950 a 1966.', 'medio'),
  ('eo78', '¿Qué estadio albergó la final del Mundial 2014?', 'Maracaná', 'Mineirão', 'A', null, 'medio'),
  ('eo79', '¿Qué club alemán ganó la Champions 1997?', 'Bayern Múnich', 'Borussia Dortmund', 'B', 'El Dortmund venció 3-1 a la Juventus.', 'medio'),
  ('eo80', '¿Quién ganó el Balón de Oro 2018?', 'Luka Modric', 'Cristiano Ronaldo', 'A', 'Cortó una década de Messi y Cristiano.', 'medio'),
  ('eo81', '¿Qué selección sudamericana nunca ganó la Copa América (hasta 2024)?', 'Paraguay', 'Ecuador', 'B', 'Paraguay la ganó en 1953 y 1979.', 'medio'),
  ('eo82', '¿Qué club español se fundó antes?', 'Athletic Club', 'Real Madrid', 'A', 'El Athletic nació en 1898; el Madrid, en 1902.', 'medio')
on conflict (id) do nothing;

-- ---------- Este o Aquel: difícil (18) ----------
insert into public.either_or_questions (id, prompt, option_a, option_b, correct, fact_note, difficulty)
values
  ('eo83', '¿Quién marcó el primer gol en la historia de los Mundiales?', 'Lucien Laurent', 'Guillermo Stábile', 'A', 'El francés marcó ante México en 1930.', 'dificil'),
  ('eo84', '¿A quién venció el Real Madrid en la final de la primera Copa de Europa (1956)?', 'Fiorentina', 'Stade de Reims', 'B', 'Ganó 4-3 en París; a la Fiorentina la venció en 1957.', 'dificil'),
  ('eo85', '¿Qué país organizó la primera Copa América en 1916?', 'Argentina', 'Uruguay', 'A', 'Uruguay fue el primer campeón.', 'dificil'),
  ('eo86', '¿Quién fue el goleador del Mundial 1978?', 'Leopoldo Luque', 'Mario Kempes', 'B', 'Kempes marcó 6 goles, dos en la final.', 'dificil'),
  ('eo87', '¿Qué club argentino ganó la Copa Intercontinental de 1967?', 'Racing Club', 'Estudiantes', 'A', 'Racing venció al Celtic; Estudiantes ganó en 1968.', 'dificil'),
  ('eo88', '¿Quién es el máximo goleador histórico de la Serie A?', 'Francesco Totti', 'Silvio Piola', 'B', 'Piola marcó 274 goles; Totti, 250.', 'dificil'),
  ('eo89', '¿Contra quién jugó Inglaterra el primer partido internacional de la historia (1872)?', 'Escocia', 'Gales', 'A', 'Terminó 0-0 en Glasgow.', 'dificil'),
  ('eo90', '¿Qué arquero marcó más goles en su carrera?', 'José Luis Chilavert', 'Rogério Ceni', 'B', 'Ceni marcó 131 goles; Chilavert, 67.', 'dificil'),
  ('eo91', '¿Qué club ganó la primera Bundesliga (1963-64)?', 'Colonia', 'Bayern Múnich', 'A', 'El Bayern ni siquiera jugó esa primera edición.', 'dificil'),
  ('eo92', '¿Dónde se jugó la final de la Eurocopa 2020?', 'Roma', 'Wembley', 'B', 'Italia venció a Inglaterra por penales.', 'dificil'),
  ('eo93', '¿Quién ganó el Balón de Oro 1995?', 'George Weah', 'Roberto Baggio', 'A', 'Primer ganador no europeo del premio.', 'dificil'),
  ('eo94', '¿Qué selección ganó el oro olímpico de fútbol en Atenas 2004?', 'Paraguay', 'Argentina', 'B', 'Argentina venció 1-0 a Paraguay en la final.', 'dificil'),
  ('eo95', '¿Qué club portugués ganó dos Copas de Europa seguidas en los 60?', 'Benfica', 'Porto', 'A', 'El Benfica de Eusébio, en 1961 y 1962.', 'dificil'),
  ('eo96', '¿Qué club ecuatoriano ganó la Libertadores 2008?', 'Barcelona SC', 'LDU de Quito', 'B', 'Primer título ecuatoriano en el torneo.', 'dificil'),
  ('eo97', '¿Qué selección jugó la final del Mundial 1958 contra Brasil?', 'Suecia', 'Unión Soviética', 'A', 'Brasil ganó 5-2 al anfitrión.', 'dificil'),
  ('eo98', '¿Quién ganó el Balón de Oro 1997?', 'Predrag Mijatović', 'Ronaldo Nazário', 'B', 'Lo ganó con 21 años, el más joven hasta entonces.', 'dificil'),
  ('eo99', '¿Qué club ganó la primera liga inglesa (1888-89)?', 'Preston North End', 'Aston Villa', 'A', 'La ganó invicto: los «Invencibles» originales.', 'dificil'),
  ('eo100', '¿A quién se le atribuye el «gol fantasma» de la final de 1966?', 'Bobby Charlton', 'Geoff Hurst', 'B', 'Su remate pegó en el travesaño y picó en la línea.', 'dificil')
on conflict (id) do nothing;

-- ---------- Mito o Verdad: fácil (36) ----------
insert into public.content_mito_verdad (id, statement, correct, fact_note, difficulty)
values
  ('mv11', 'Argentina ganó el Mundial de Qatar 2022.', 'verdad', 'Venció a Francia por penales tras el 3-3.', 'facil'),
  ('mv12', 'Cristiano Ronaldo ganó un Mundial con Portugal.', 'mito', 'Nunca lo ganó; su mayor título con Portugal es la Eurocopa 2016.', 'facil'),
  ('mv13', 'Cada equipo arranca el partido con 11 jugadores.', 'verdad', 'Once por lado, incluido el arquero.', 'facil'),
  ('mv14', 'Una tarjeta amarilla expulsa directamente al jugador.', 'mito', 'La expulsión es con roja directa o con doble amarilla.', 'facil'),
  ('mv15', 'Argentina ganó 3 Mundiales.', 'verdad', '1978, 1986 y 2022.', 'facil'),
  ('mv16', 'El Mundial masculino se juega cada 2 años.', 'mito', 'Se disputa cada 4 años.', 'facil'),
  ('mv17', 'España ganó la Eurocopa 2024.', 'verdad', 'Venció 2-1 a Inglaterra en la final de Berlín.', 'facil'),
  ('mv18', 'Neymar es argentino.', 'mito', 'Es brasileño, nacido en Mogi das Cruzes.', 'facil'),
  ('mv19', 'El Real Madrid es el club con más Champions League.', 'verdad', 'Suma 15 títulos hasta 2024.', 'facil'),
  ('mv20', 'El penal se patea desde 20 metros.', 'mito', 'Se ejecuta desde los 11 metros.', 'facil'),
  ('mv21', 'El Superclásico argentino lo juegan Boca y River.', 'verdad', 'Es el clásico más grande del fútbol argentino.', 'facil'),
  ('mv22', 'El arquero puede usar las manos en cualquier parte de la cancha.', 'mito', 'Solo puede usarlas dentro de su propia área.', 'facil'),
  ('mv23', 'Alemania ganó el Mundial 2014 en Brasil.', 'verdad', 'Venció 1-0 a Argentina en la final con gol de Götze.', 'facil'),
  ('mv24', 'Pelé jugó toda su carrera en clubes europeos.', 'mito', 'Jugó en el Santos y en el Cosmos de Nueva York.', 'facil'),
  ('mv25', 'Mbappé fue campeón del mundo a los 19 años.', 'verdad', 'Ganó Rusia 2018 con Francia y marcó en la final.', 'facil'),
  ('mv26', 'La Premier League es la liga de España.', 'mito', 'Es la liga de Inglaterra; la española es LaLiga.', 'facil'),
  ('mv27', 'Messi ganó 8 Balones de Oro.', 'verdad', 'Récord absoluto del premio hasta 2024.', 'facil'),
  ('mv28', 'Italia jugó el Mundial 2022.', 'mito', 'No clasificó a Qatar 2022 pese a ser campeona de Europa.', 'facil'),
  ('mv29', 'El Camp Nou es el estadio del Barcelona.', 'verdad', 'Es su casa desde 1957.', 'facil'),
  ('mv30', 'Maradona nació en Brasil.', 'mito', 'Nació en Lanús, Argentina, en 1960.', 'facil'),
  ('mv31', 'Un gol de tiro libre directo vale sin que la toque otro jugador.', 'verdad', 'El tiro libre directo puede terminar en gol sin desvíos.', 'facil'),
  ('mv32', 'El córner lo debe patear siempre el arquero.', 'mito', 'Puede ejecutarlo cualquier jugador del equipo.', 'facil'),
  ('mv33', 'Francia ganó los Mundiales de 1998 y 2018.', 'verdad', 'Fue local en 1998 y campeona en Rusia 2018.', 'facil'),
  ('mv34', 'Cristiano Ronaldo es zurdo.', 'mito', 'Es diestro, aunque remata bien con ambas piernas.', 'facil'),
  ('mv35', 'El Maracaná está en Río de Janeiro.', 'verdad', 'Albergó las finales de los Mundiales 1950 y 2014.', 'facil'),
  ('mv36', 'Un hat-trick son dos goles del mismo jugador.', 'mito', 'Son tres goles del mismo jugador en un partido.', 'facil'),
  ('mv37', 'Sergio Ramos jugó en el Real Madrid.', 'verdad', 'Entre 2005 y 2021, con 4 Champions ganadas.', 'facil'),
  ('mv38', 'Al Real Madrid-Barcelona se lo conoce como «El Clásico».', 'verdad', 'Es el nombre tradicional del duelo entre ambos.', 'facil'),
  ('mv39', 'Messi debutó profesionalmente en River Plate.', 'mito', 'Debutó en el Barcelona en 2004.', 'facil'),
  ('mv40', 'El saque inicial se hace desde el círculo central.', 'verdad', 'Cada tiempo y cada gol se reanudan desde el mediocampo.', 'facil'),
  ('mv41', 'El saque de banda se puede hacer con una sola mano.', 'mito', 'Debe hacerse con las dos manos y por encima de la cabeza.', 'facil'),
  ('mv42', 'Qatar 2022 fue el primer Mundial en Medio Oriente.', 'verdad', 'También fue el primero jugado en noviembre y diciembre.', 'facil'),
  ('mv43', 'Ronaldinho es uruguayo.', 'mito', 'Es brasileño, nacido en Porto Alegre.', 'facil'),
  ('mv44', 'La Copa América es un torneo de clubes.', 'mito', 'Es el torneo de selecciones de la Conmebol.', 'facil'),
  ('mv45', 'Un gol de cabeza vale dos puntos.', 'mito', 'Todos los goles valen lo mismo: uno.', 'facil'),
  ('mv46', 'La selección de Brasil viste tradicionalmente camiseta amarilla.', 'verdad', 'La «amarelinha» se adoptó tras el Maracanazo de 1950.', 'facil')
on conflict (id) do nothing;

-- ---------- Mito o Verdad: medio (36) ----------
insert into public.content_mito_verdad (id, statement, correct, fact_note, difficulty)
values
  ('mv47', 'Gerd Müller fue el goleador del Mundial 1970.', 'verdad', 'Marcó 10 goles en México 1970.', 'medio'),
  ('mv48', 'Thierry Henry ganó un Balón de Oro.', 'mito', 'Nunca lo ganó; fue segundo en 2003.', 'medio'),
  ('mv49', 'Boca Juniors ganó la Copa Libertadores 6 veces.', 'verdad', '1977, 1978, 2000, 2001, 2003 y 2007.', 'medio'),
  ('mv50', 'La Champions League se llamó así desde 1955.', 'mito', 'Fue la Copa de Europa hasta el cambio de formato en 1992.', 'medio'),
  ('mv51', 'Alemania le ganó 7-1 a Brasil en el Mundial 2014.', 'verdad', 'Fue la semifinal en Belo Horizonte, el «Mineirazo».', 'medio'),
  ('mv52', 'Inglaterra ganó dos Mundiales.', 'mito', 'Ganó solo el de 1966, como local.', 'medio'),
  ('mv53', 'Uruguay ganó 15 Copas América.', 'verdad', 'Solo Argentina la ganó más veces: 16 hasta 2024.', 'medio'),
  ('mv54', 'Romário fue campeón del mundo en 2002.', 'mito', 'Fue campeón en 1994; no fue convocado en 2002.', 'medio'),
  ('mv55', 'El Ajax ganó tres Copas de Europa seguidas en los 70.', 'verdad', '1971, 1972 y 1973, con Cruyff como figura.', 'medio'),
  ('mv56', 'El Bayern Múnich ganó todas las Bundesligas de la historia.', 'mito', 'Otros clubes, como el Borussia Dortmund, también fueron campeones.', 'medio'),
  ('mv57', 'El «Dibu» Martínez atajó un penal en la tanda de la final de Qatar 2022.', 'verdad', 'Le atajó el remate a Kingsley Coman.', 'medio'),
  ('mv58', 'Maradona jugó en el Real Madrid.', 'mito', 'En España jugó en el Barcelona y en el Sevilla.', 'medio'),
  ('mv59', 'Cristiano Ronaldo es el máximo goleador de la historia de la Champions.', 'verdad', 'Supera los 140 goles en el torneo.', 'medio'),
  ('mv60', 'La Juventus nunca jugó en la Serie B.', 'mito', 'Descendió en 2006 por el caso Calciopoli.', 'medio'),
  ('mv61', 'El Leicester City ganó la Premier League 2015-16.', 'verdad', 'La hazaña pagaba 5000 a 1 en las apuestas.', 'medio'),
  ('mv62', 'Brasil perdió la final del Mundial 2002.', 'mito', 'La ganó 2-0 a Alemania con doblete de Ronaldo.', 'medio'),
  ('mv63', 'Pelé debutó en un Mundial con 17 años.', 'verdad', 'En Suecia 1958, donde marcó 6 goles.', 'medio'),
  ('mv64', 'Solo clubes argentinos y brasileños ganaron la Libertadores.', 'mito', 'También la ganaron clubes uruguayos, paraguayos, chilenos, colombianos y ecuatorianos.', 'medio'),
  ('mv65', 'Gareth Bale ganó cinco Champions con el Real Madrid.', 'verdad', '2014, 2016, 2017, 2018 y 2022.', 'medio'),
  ('mv66', 'Messi nunca ganó un Mundial Sub-20.', 'mito', 'Ganó el de Países Bajos 2005 y fue el goleador.', 'medio'),
  ('mv67', 'España ganó Eurocopa 2008, Mundial 2010 y Eurocopa 2012 al hilo.', 'verdad', 'Único triplete de esa magnitud entre selecciones.', 'medio'),
  ('mv68', 'El Atlético de Madrid ganó una Champions League.', 'mito', 'Perdió las finales de 1974, 2014 y 2016.', 'medio'),
  ('mv69', 'Olimpia de Paraguay ganó la Copa Libertadores.', 'verdad', 'Tres veces: 1979, 1990 y 2002.', 'medio'),
  ('mv70', 'Hungría ganó el Mundial de 1954.', 'mito', 'Perdió la final 3-2 con Alemania, el «Milagro de Berna».', 'medio'),
  ('mv71', 'El arquero no puede tomar con las manos un pase deliberado con el pie de un compañero.', 'verdad', 'Es la regla del retroceso, vigente desde 1992.', 'medio'),
  ('mv72', 'El Mundial de 1942 lo ganó Italia.', 'mito', 'No se disputó por la Segunda Guerra Mundial.', 'medio'),
  ('mv73', 'Didier Drogba nunca ganó la Champions.', 'mito', 'La ganó con el Chelsea en 2012 y marcó en la final.', 'medio'),
  ('mv74', 'Estados Unidos es la selección con más Mundiales femeninos.', 'verdad', 'Cuatro títulos hasta 2024.', 'medio'),
  ('mv75', 'Un expulsado puede ser reemplazado por un suplente.', 'mito', 'El equipo queda con un jugador menos el resto del partido.', 'medio'),
  ('mv76', 'El Bayern ganó la Champions 2020 con puntaje perfecto.', 'verdad', 'Ganó los 11 partidos que disputó en el torneo.', 'medio'),
  ('mv77', 'El Mundial de 1930 fue televisado en vivo.', 'mito', 'La primera transmisión televisiva de un Mundial fue en 1954.', 'medio'),
  ('mv78', 'San Lorenzo ganó la Copa Libertadores 2014.', 'verdad', 'Su primera, ante Nacional de Paraguay.', 'medio'),
  ('mv79', 'El Manchester City ganó la Champions antes de 2023.', 'mito', 'Su primera fue en 2023, ante el Inter.', 'medio'),
  ('mv80', 'El gol de visitante ya no vale doble en la Champions.', 'verdad', 'La UEFA eliminó la regla en 2021.', 'medio'),
  ('mv81', 'La Premier League se fundó en 1888.', 'mito', 'Se creó en 1992; en 1888 nació la Football League.', 'medio'),
  ('mv82', 'Marruecos llegó a semifinales del Mundial 2022.', 'verdad', 'Fue la primera selección africana en lograrlo.', 'medio')
on conflict (id) do nothing;

-- ---------- Mito o Verdad: difícil (18) ----------
insert into public.content_mito_verdad (id, statement, correct, fact_note, difficulty)
values
  ('mv83', 'Alberto Spencer es el máximo goleador histórico de la Copa Libertadores.', 'verdad', 'Marcó 54 goles, la mayoría con Peñarol.', 'dificil'),
  ('mv84', 'La FIFA se fundó en 1930, junto con el primer Mundial.', 'mito', 'Se fundó en 1904 en París.', 'dificil'),
  ('mv85', 'India clasificó al Mundial de 1950 pero no participó.', 'verdad', 'Se retiró antes del torneo.', 'dificil'),
  ('mv86', 'Di Stéfano jugó tres Mundiales.', 'mito', 'Nunca llegó a disputar un Mundial.', 'dificil'),
  ('mv87', 'Estudiantes de La Plata ganó tres Libertadores seguidas.', 'verdad', '1968, 1969 y 1970.', 'dificil'),
  ('mv88', 'El Balón de Oro premió a jugadores de todo el mundo desde su creación.', 'mito', 'Hasta 1995 solo podían ganarlo jugadores europeos.', 'dificil'),
  ('mv89', 'El Mundial de 1950 se definió con una final única oficial.', 'mito', 'Se definió en un cuadrangular; el Uruguay-Brasil fue el partido decisivo.', 'dificil'),
  ('mv90', 'Oleg Salenko marcó 5 goles en un partido de Mundial.', 'verdad', 'En el 6-1 de Rusia a Camerún, en 1994.', 'dificil'),
  ('mv91', 'La Copa Intercontinental la organizaba la FIFA.', 'mito', 'La organizaban UEFA y Conmebol; la FIFA creó el Mundial de Clubes en 2000.', 'dificil'),
  ('mv92', 'El Nottingham Forest ganó dos Copas de Europa seguidas.', 'verdad', 'En 1979 y 1980, con Brian Clough como DT.', 'dificil'),
  ('mv93', 'Brasil jugó de verde la final del Mundial 1958.', 'mito', 'Usó camiseta azul porque Suecia vestía de amarillo.', 'dificil'),
  ('mv94', 'El Saprissa de Costa Rica fue tercero en un Mundial de Clubes.', 'verdad', 'En la edición de Japón 2005.', 'dificil'),
  ('mv95', 'Los 3 puntos por victoria se estrenaron en el Mundial de 1990.', 'mito', 'En Mundiales se aplicaron por primera vez en 1994.', 'dificil'),
  ('mv96', 'Chilavert marcó un hat-trick de penales en un partido.', 'verdad', 'Con Vélez, ante Ferro, en 1999.', 'dificil'),
  ('mv97', 'El Mundial de 1934 tuvo fase de grupos.', 'mito', 'Se jugó íntegramente por eliminación directa.', 'dificil'),
  ('mv98', 'El Athletic Club nunca descendió de Primera División.', 'verdad', 'Junto a Real Madrid y Barcelona, nunca perdió la categoría.', 'dificil'),
  ('mv99', 'Eusébio ganó un Mundial con Portugal.', 'mito', 'Fue el goleador de 1966, pero Portugal terminó tercero.', 'dificil'),
  ('mv100', 'La Recopa Sudamericana la juegan los campeones de Libertadores y Sudamericana.', 'verdad', 'Enfrenta a los ganadores de ambos torneos del año anterior.', 'dificil')
on conflict (id) do nothing;

commit;
