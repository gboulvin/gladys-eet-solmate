# EET SolMate

Balkonkraftwerk-Speicher: Ladestand, Solarproduktion und eingespeiste Leistung über die EET-Cloud.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **EET SolMate** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und geben Sie die **Seriennummer** Ihres SolMate und Ihr **Benutzerpasswort** (das der SolMate-App) ein. Klicken Sie auf **Verbindung testen** und speichern Sie. Die Integration liest Ihren SolMate über die EET-Cloud (Internetzugang erforderlich, keine lokale Verbindung). Optional: die Schwelle für schwache Batterie (Standard 20 %) und das Aktualisierungsintervall (Standard 5 Minuten).

## Verwendung

Öffnen Sie den Tab **Erkennung** und fügen Sie das Gerät **EET SolMate** hinzu. Es veröffentlicht den Ladestand (%), die Solarproduktion (W) und die ins Haus eingespeiste Leistung (W) mit Verlauf.

## Szenen und Dashboards

**Auslöser**: _Batterie schwach_ (der Ladestand erreicht die konfigurierte Schwelle, Variable `battery`), _SolMate offline_ und _SolMate wieder online_.

**Aktionen**: _SolMate aktualisieren_, _Maximale Einspeisung einstellen_ (0 bis 800 W), _Minimalen Ladestand einstellen_ (0 bis 100 %), _Einspeisung boosten_ (Leistung und Dauer in Minuten, 0 beendet den Boost).

**Widget**: _SolMate-Status_ zeigt Batterie, Solarproduktion, eingespeiste Leistung, Cloud-Status, die Einstellungen und eine Schaltfläche zum Aktualisieren.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-eet-solmate/issues).
