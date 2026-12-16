// EmberTurtle installer and uninstaller (one source, two programs).
//   Setup.exe      : compiled normally, carries payload.zip, uninstall.exe and the icon.
//   Uninstall.exe  : compiled with /define:UNINSTALLER, no payload.
// Command line: /S silent, /D=<folder> install folder, /purge also delete user data on uninstall.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("EmberTurtle")]
[assembly: AssemblyProduct("EmberTurtle")]
[assembly: AssemblyCompany("EmberTurtle")]
[assembly: AssemblyDescription("EmberTurtle, a fast private browser")]
[assembly: AssemblyCopyright("MPL 2.0. Built on Firefox, a trademark of the Mozilla Foundation.")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyFileVersion("1.0.0.0")]

static class T
{
    public static readonly Color Base = ColorTranslator.FromHtml("#17120F");
    public static readonly Color Side = ColorTranslator.FromHtml("#120E0B");
    public static readonly Color Surface = ColorTranslator.FromHtml("#221A15");
    public static readonly Color Raised = ColorTranslator.FromHtml("#2C221B");
    public static readonly Color Border = ColorTranslator.FromHtml("#3A2C22");
    public static readonly Color Text = ColorTranslator.FromHtml("#F2E8DF");
    public static readonly Color Muted = ColorTranslator.FromHtml("#9A8B7E");
    public static readonly Color Ember = ColorTranslator.FromHtml("#E8742A");
    public static readonly Color OnEmber = ColorTranslator.FromHtml("#1A0D05");
    public const string AppName = "EmberTurtle";
    public const string RegKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\EmberTurtle";
    public const string Site = "https://github.com/itzalexzprime/emberturtle";

    // Items the installer creates inside the install folder. Uninstall removes only these.
    public static readonly string[] Items = { "app", "home", "skeleton", "EmberTurtle.exe", "Uninstall.exe", "VERSION", "LICENSE.txt", "NOTICE.txt" };

    public static string DefaultDir()
    {
        return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", AppName);
    }
    public static string StartMenuLink()
    {
        return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), AppName + ".lnk");
    }
    public static string DesktopLink()
    {
        return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), AppName + ".lnk");
    }
}

static class Sprite
{
    static readonly string[] Rows = {
        "....KKKKKKKK......", "..KKOOHHHHOOKK....", ".KOOHHDOODHHOOK...", "KOOHDOOHHOODOOKSSS", "KODDOOODDOOODDKSES",
        "KOOOOOOOOOOOOKKSSS", ".KKKKKKKKKKKKKSSS.", "..KSSK....KSSK....", "..KSSK....KSSK....", "..KKKK....KKKK...."
    };
    static Color C(char c)
    {
        switch (c)
        {
            case 'K': return ColorTranslator.FromHtml("#6B3414");
            case 'O': return ColorTranslator.FromHtml("#E8742A");
            case 'H': return ColorTranslator.FromHtml("#F2A65A");
            case 'D': return ColorTranslator.FromHtml("#B8501A");
            case 'S': return ColorTranslator.FromHtml("#C99A62");
            case 'E': return ColorTranslator.FromHtml("#1A0D05");
        }
        return Color.Transparent;
    }
    public static void Draw(Graphics g, int x, int y, int cell)
    {
        g.SmoothingMode = SmoothingMode.None;
        g.PixelOffsetMode = PixelOffsetMode.Half;
        for (int r = 0; r < Rows.Length; r++)
            for (int c = 0; c < Rows[r].Length; c++)
            {
                Color col = C(Rows[r][c]);
                if (col == Color.Transparent) continue;
                using (var b = new SolidBrush(col)) g.FillRectangle(b, x + c * cell, y + r * cell, cell, cell);
            }
    }
    public const int Width = 18, Height = 10;
}

static class Sys
{
    public static void MakeShortcut(string lnk, string target, string workDir, string icon, string desc)
    {
        Type t = Type.GetTypeFromProgID("WScript.Shell");
        object sh = Activator.CreateInstance(t);
        object l = t.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, sh, new object[] { lnk });
        Type lt = l.GetType();
        lt.InvokeMember("TargetPath", BindingFlags.SetProperty, null, l, new object[] { target });
        lt.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, l, new object[] { workDir });
        lt.InvokeMember("IconLocation", BindingFlags.SetProperty, null, l, new object[] { icon });
        lt.InvokeMember("Description", BindingFlags.SetProperty, null, l, new object[] { desc });
        lt.InvokeMember("Save", BindingFlags.InvokeMethod, null, l, null);
    }

    // Programs running from the install folder (the browser, not this installer)
    public static List<Process> RunningFrom(string dir)
    {
        var list = new List<Process>();
        string prefix = Path.GetFullPath(dir).TrimEnd('\\') + "\\";
        string self = Process.GetCurrentProcess().MainModule.FileName;
        foreach (Process p in Process.GetProcesses())
        {
            try
            {
                string path = p.MainModule.FileName;
                if (path.StartsWith(prefix, StringComparison.OrdinalIgnoreCase) &&
                    !string.Equals(path, self, StringComparison.OrdinalIgnoreCase)) list.Add(p);
            }
            catch { }
        }
        return list;
    }

    public static void DeleteItems(string dir)
    {
        foreach (string item in T.Items)
        {
            string p = Path.Combine(dir, item);
            try
            {
                if (Directory.Exists(p)) Directory.Delete(p, true);
                else if (File.Exists(p)) File.Delete(p);
            }
            catch { }
        }
    }

    public static string NormalizeInstallDir(string dir)
    {
        dir = Path.GetFullPath(dir.Trim().TrimEnd('\\'));
        // Always use a folder called EmberTurtle, so uninstall never touches an unrelated folder
        if (!string.Equals(Path.GetFileName(dir), T.AppName, StringComparison.OrdinalIgnoreCase))
            dir = Path.Combine(dir, T.AppName);
        return dir;
    }
}

#if !UNINSTALLER
static class Installer
{
    public delegate void Progress(int percent, string status);

    public static string ReadVersion()
    {
        using (Stream s = Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip"))
        using (var zip = new ZipArchive(s, ZipArchiveMode.Read))
        {
            ZipArchiveEntry e = zip.GetEntry("VERSION");
            if (e == null) return "1.0.0";
            using (var r = new StreamReader(e.Open())) return r.ReadToEnd().Trim();
        }
    }

    public static void Install(string dir, bool desktop, bool startMenu, Progress report)
    {
        Directory.CreateDirectory(dir);
        report(1, "Preparing");
        Sys.DeleteItems(dir);

        string root = Path.GetFullPath(dir).TrimEnd('\\') + "\\";
        using (Stream s = Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip"))
        using (var zip = new ZipArchive(s, ZipArchiveMode.Read))
        {
            long total = 0;
            foreach (ZipArchiveEntry e in zip.Entries) total += e.Length;
            if (total == 0) total = 1;
            long done = 0;
            int lastPct = -1;
            foreach (ZipArchiveEntry e in zip.Entries)
            {
                string rel = e.FullName.Replace('/', '\\');
                string dest = Path.GetFullPath(Path.Combine(dir, rel));
                if (!dest.StartsWith(root, StringComparison.OrdinalIgnoreCase)) continue; // never write outside the folder
                if (rel.EndsWith("\\") || e.Name.Length == 0) { Directory.CreateDirectory(dest); continue; }
                Directory.CreateDirectory(Path.GetDirectoryName(dest));
                using (Stream src = e.Open())
                using (var dst = new FileStream(dest, FileMode.Create, FileAccess.Write))
                {
                    byte[] buf = new byte[262144];
                    int n;
                    while ((n = src.Read(buf, 0, buf.Length)) > 0)
                    {
                        dst.Write(buf, 0, n);
                        done += n;
                        int pct = (int)(done * 92 / total) + 2;
                        if (pct != lastPct) { lastPct = pct; report(pct, "Copying files"); }
                    }
                }
            }
        }

        report(95, "Creating the uninstaller");
        using (Stream u = Assembly.GetExecutingAssembly().GetManifestResourceStream("uninstall.exe"))
        using (var f = new FileStream(Path.Combine(dir, "Uninstall.exe"), FileMode.Create, FileAccess.Write))
            u.CopyTo(f);

        report(97, "Creating shortcuts");
        string exe = Path.Combine(dir, "EmberTurtle.exe");
        if (startMenu) Sys.MakeShortcut(T.StartMenuLink(), exe, dir, exe + ",0", "EmberTurtle, a fast private browser");
        if (desktop) Sys.MakeShortcut(T.DesktopLink(), exe, dir, exe + ",0", "EmberTurtle, a fast private browser");

        report(99, "Registering");
        string version = ReadVersion();
        using (RegistryKey k = Registry.CurrentUser.CreateSubKey(T.RegKey))
        {
            k.SetValue("DisplayName", T.AppName);
            k.SetValue("DisplayVersion", version);
            k.SetValue("Publisher", T.AppName);
            k.SetValue("InstallLocation", dir);
            k.SetValue("DisplayIcon", exe + ",0");
            k.SetValue("UninstallString", "\"" + Path.Combine(dir, "Uninstall.exe") + "\"");
            k.SetValue("QuietUninstallString", "\"" + Path.Combine(dir, "Uninstall.exe") + "\" /S");
            k.SetValue("URLInfoAbout", T.Site);
            k.SetValue("NoModify", 1, RegistryValueKind.DWord);
            k.SetValue("NoRepair", 1, RegistryValueKind.DWord);
            long size = 0;
            foreach (string f in Directory.GetFiles(dir, "*", SearchOption.AllDirectories)) size += new FileInfo(f).Length;
            k.SetValue("EstimatedSize", (int)(size / 1024), RegistryValueKind.DWord);
        }
        report(100, "Done");
    }
}
#endif

class Meter : Control
{
    int value;
    public Meter() { SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint, true); Height = 10; }
    public int Value { get { return value; } set { this.value = Math.Max(0, Math.Min(100, value)); Invalidate(); } }
    protected override void OnPaint(PaintEventArgs e)
    {
        Graphics g = e.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.Clear(T.Base);
        using (var b = new SolidBrush(T.Raised)) FillRound(g, b, new Rectangle(0, 0, Width - 1, Height - 1), 5);
        int w = (int)((Width - 1) * value / 100.0);
        if (w > 4) using (var b = new SolidBrush(T.Ember)) FillRound(g, b, new Rectangle(0, 0, w, Height - 1), 5);
    }
    static void FillRound(Graphics g, Brush b, Rectangle r, int rad)
    {
        using (var p = new GraphicsPath())
        {
            int d = rad * 2;
            p.AddArc(r.X, r.Y, d, d, 180, 90); p.AddArc(r.Right - d, r.Y, d, d, 270, 90);
            p.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90); p.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
            p.CloseFigure(); g.FillPath(b, p);
        }
    }
}

class WizardForm : Form
{
    readonly bool uninstall;
    readonly string targetDir;
    Panel pageOptions, pageProgress, pageDone;
    TextBox pathBox;
    CheckBox cbDesktop, cbMenu, cbLaunch, cbPurge;
    Label progressStatus, doneTitle, doneText;
    Meter meter;
    Button primary, secondary;
    string installedDir;

    static Label MakeLabel(string text, float size, Color color, FontStyle style, int x, int y, int w, int h)
    {
        var l = new Label { Text = text, ForeColor = color, BackColor = Color.Transparent, AutoSize = false, Left = x, Top = y, Width = w, Height = h };
        l.Font = new Font("Segoe UI", size, style);
        return l;
    }

    static Button MakeButton(string text, bool accent, int x, int y, int w)
    {
        var b = new Button { Text = text, Left = x, Top = y, Width = w, Height = 38, FlatStyle = FlatStyle.Flat, Cursor = Cursors.Hand };
        b.Font = new Font("Segoe UI", 10f, FontStyle.Regular);
        b.FlatAppearance.BorderSize = 0;
        b.BackColor = accent ? T.Ember : T.Raised;
        b.ForeColor = accent ? T.OnEmber : T.Text;
        b.FlatAppearance.MouseOverBackColor = accent ? ColorTranslator.FromHtml("#F08A45") : T.Border;
        return b;
    }

    static CheckBox MakeCheck(string text, bool on, int x, int y)
    {
        var c = new CheckBox { Text = text, Checked = on, Left = x, Top = y, Width = 380, Height = 26, ForeColor = T.Text, BackColor = Color.Transparent, FlatStyle = FlatStyle.Standard };
        c.Font = new Font("Segoe UI", 10f);
        return c;
    }

    public WizardForm(bool uninstall, string dir)
    {
        this.uninstall = uninstall;
        targetDir = dir;
        Text = uninstall ? "Uninstall EmberTurtle" : "EmberTurtle Setup";
        ClientSize = new Size(640, 420);
        StartPosition = FormStartPosition.CenterScreen;
        FormBorderStyle = FormBorderStyle.FixedSingle;
        MaximizeBox = false;
        BackColor = T.Base;
        Font = new Font("Segoe UI", 10f);
        try { Icon = Icon.ExtractAssociatedIcon(Process.GetCurrentProcess().MainModule.FileName); } catch { }
        DoubleBuffered = true;
        Build();
    }

    void Build()
    {
        int left = 240;
        pageOptions = new Panel { Left = left, Top = 0, Width = 400, Height = 420, BackColor = T.Base };
        pageProgress = new Panel { Left = left, Top = 0, Width = 400, Height = 420, BackColor = T.Base, Visible = false };
        pageDone = new Panel { Left = left, Top = 0, Width = 400, Height = 420, BackColor = T.Base, Visible = false };
        Controls.Add(pageOptions); Controls.Add(pageProgress); Controls.Add(pageDone);

        if (!uninstall)
        {
            pageOptions.Controls.Add(MakeLabel("Install EmberTurtle", 20f, T.Text, FontStyle.Regular, 8, 36, 380, 40));
            pageOptions.Controls.Add(MakeLabel("A fast, private browser with no tracking.", 10f, T.Muted, FontStyle.Regular, 10, 80, 380, 24));
            pageOptions.Controls.Add(MakeLabel("Install to", 9.5f, T.Muted, FontStyle.Regular, 10, 130, 300, 20));
            pathBox = new TextBox { Left = 10, Top = 154, Width = 296, Text = targetDir, BackColor = T.Surface, ForeColor = T.Text, BorderStyle = BorderStyle.FixedSingle };
            pathBox.Font = new Font("Segoe UI", 10f);
            pageOptions.Controls.Add(pathBox);
            var browse = MakeButton("Browse", false, 314, 150, 76);
            browse.Height = 30;
            browse.Click += delegate
            {
                using (var d = new FolderBrowserDialog())
                {
                    d.Description = "Choose where to install EmberTurtle";
                    if (d.ShowDialog(this) == DialogResult.OK) pathBox.Text = Path.Combine(d.SelectedPath, T.AppName);
                }
            };
            pageOptions.Controls.Add(browse);
            cbMenu = MakeCheck("Add to the Start menu", true, 10, 204);
            cbDesktop = MakeCheck("Add a desktop shortcut", true, 10, 234);
            pageOptions.Controls.Add(cbMenu); pageOptions.Controls.Add(cbDesktop);
            pageOptions.Controls.Add(MakeLabel("No account, no telemetry. Installs for you only, no admin rights needed.", 9f, T.Muted, FontStyle.Regular, 10, 280, 380, 40));
            primary = MakeButton("Install", true, 214, 352, 176);
            secondary = MakeButton("Cancel", false, 118, 352, 88);
            primary.Click += delegate { StartInstall(); };
            secondary.Click += delegate { Close(); };
            pageOptions.Controls.Add(primary); pageOptions.Controls.Add(secondary);
            AcceptButton = primary;
        }
        else
        {
            pageOptions.Controls.Add(MakeLabel("Remove EmberTurtle?", 20f, T.Text, FontStyle.Regular, 8, 36, 380, 40));
            pageOptions.Controls.Add(MakeLabel("This removes the program from " + targetDir + ".", 10f, T.Muted, FontStyle.Regular, 10, 84, 380, 44));
            cbPurge = MakeCheck("Also delete my settings, bookmarks and history", false, 10, 150);
            cbPurge.Width = 380;
            pageOptions.Controls.Add(cbPurge);
            primary = MakeButton("Uninstall", true, 214, 352, 176);
            secondary = MakeButton("Cancel", false, 118, 352, 88);
            primary.Click += delegate { StartUninstall(); };
            secondary.Click += delegate { Close(); };
            pageOptions.Controls.Add(primary); pageOptions.Controls.Add(secondary);
            AcceptButton = primary;
        }

        pageProgress.Controls.Add(MakeLabel(uninstall ? "Removing EmberTurtle" : "Installing EmberTurtle", 20f, T.Text, FontStyle.Regular, 8, 36, 380, 40));
        progressStatus = MakeLabel("Preparing", 10f, T.Muted, FontStyle.Regular, 10, 110, 380, 24);
        pageProgress.Controls.Add(progressStatus);
        meter = new Meter { Left = 10, Top = 144, Width = 380 };
        pageProgress.Controls.Add(meter);

        doneTitle = MakeLabel("", 20f, T.Text, FontStyle.Regular, 8, 36, 380, 40);
        doneText = MakeLabel("", 10f, T.Muted, FontStyle.Regular, 10, 84, 380, 60);
        pageDone.Controls.Add(doneTitle); pageDone.Controls.Add(doneText);
        cbLaunch = MakeCheck("Start EmberTurtle now", true, 10, 170);
        pageDone.Controls.Add(cbLaunch);
        var finish = MakeButton("Finish", true, 214, 352, 176);
        finish.Click += delegate
        {
            if (!uninstall && cbLaunch.Checked && installedDir != null)
            {
                try { Process.Start(new ProcessStartInfo(Path.Combine(installedDir, "EmberTurtle.exe")) { WorkingDirectory = installedDir }); } catch { }
            }
            Close();
        };
        pageDone.Controls.Add(finish);
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        base.OnPaint(e);
        Graphics g = e.Graphics;
        using (var b = new SolidBrush(T.Side)) g.FillRectangle(b, 0, 0, 240, ClientSize.Height);
        using (var p = new Pen(T.Border)) g.DrawLine(p, 239, 0, 239, ClientSize.Height);
        int cell = 9;
        Sprite.Draw(g, (240 - Sprite.Width * cell) / 2, 120, cell);
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.ClearTypeGridFit;
        using (var f = new Font("Segoe UI", 18f, FontStyle.Regular))
        using (var tb = new SolidBrush(T.Text))
        {
            var sf = new StringFormat { Alignment = StringAlignment.Center };
            g.DrawString(T.AppName, f, tb, new RectangleF(0, 232, 240, 36), sf);
        }
        using (var f = new Font("Segoe UI", 9f))
        using (var mb = new SolidBrush(T.Muted))
        {
            var sf = new StringFormat { Alignment = StringAlignment.Center };
            g.DrawString("Built on Firefox", f, mb, new RectangleF(0, 270, 240, 22), sf);
        }
    }

    void Show(Panel p) { pageOptions.Visible = pageProgress.Visible = pageDone.Visible = false; p.Visible = true; }

    void SetProgress(int pct, string status)
    {
        if (InvokeRequired) { BeginInvoke(new Action<int, string>(SetProgress), pct, status); return; }
        meter.Value = pct; progressStatus.Text = status;
    }

    bool EnsureClosed(string dir)
    {
        while (true)
        {
            var running = Sys.RunningFrom(dir);
            if (running.Count == 0) return true;
            var r = MessageBox.Show(this, "EmberTurtle is running. Close it, then choose Retry.", T.AppName, MessageBoxButtons.RetryCancel, MessageBoxIcon.Information);
            if (r != DialogResult.Retry) return false;
        }
    }

#if !UNINSTALLER
    void StartInstall()
    {
        string dir;
        try { dir = Sys.NormalizeInstallDir(pathBox.Text); }
        catch { MessageBox.Show(this, "That folder is not valid.", T.AppName, MessageBoxButtons.OK, MessageBoxIcon.Warning); return; }
        if (!EnsureClosed(dir)) return;
        bool desk = cbDesktop.Checked, menu = cbMenu.Checked;
        Show(pageProgress);
        var th = new Thread(delegate()
        {
            try
            {
                Installer.Install(dir, desk, menu, SetProgress);
                BeginInvoke(new Action(delegate
                {
                    installedDir = dir;
                    doneTitle.Text = "EmberTurtle is ready";
                    doneText.Text = "Installed to " + dir + ". Open it from the Start menu any time.";
                    Show(pageDone);
                }));
            }
            catch (Exception ex)
            {
                BeginInvoke(new Action(delegate
                {
                    MessageBox.Show(this, "Setup could not finish.\n\n" + ex.Message, T.AppName, MessageBoxButtons.OK, MessageBoxIcon.Error);
                    Close();
                }));
            }
        });
        th.IsBackground = true; th.Start();
    }
    void StartUninstall() { }
#else
    void StartInstall() { }
    void StartUninstall()
    {
        if (!EnsureClosed(targetDir)) return;
        bool purge = cbPurge.Checked;
        Show(pageProgress);
        var th = new Thread(delegate()
        {
            try
            {
                Remover.Remove(targetDir, purge, SetProgress);
                BeginInvoke(new Action(delegate
                {
                    doneTitle.Text = "EmberTurtle was removed";
                    doneText.Text = purge ? "Your settings and data were deleted too." : "Your settings and data were kept in case you come back.";
                    cbLaunch.Visible = false;
                    Show(pageDone);
                }));
            }
            catch (Exception ex)
            {
                BeginInvoke(new Action(delegate
                {
                    MessageBox.Show(this, "Uninstall could not finish.\n\n" + ex.Message, T.AppName, MessageBoxButtons.OK, MessageBoxIcon.Error);
                    Close();
                }));
            }
        });
        th.IsBackground = true; th.Start();
    }
#endif
}

#if UNINSTALLER
delegate void WizardProgress(int percent, string status);

static class Remover
{
    static void TryDeleteDir(string p)
    {
        try { if (Directory.Exists(p)) Directory.Delete(p, true); } catch { }
    }

    public static void Remove(string dir, bool purge, WizardProgress report)
    {
        report(5, "Removing shortcuts");
        try { File.Delete(T.StartMenuLink()); } catch { }
        try { File.Delete(T.DesktopLink()); } catch { }

        report(20, "Removing program files");
        foreach (string item in T.Items)
        {
            if (string.Equals(item, "Uninstall.exe", StringComparison.OrdinalIgnoreCase)) continue; // this program, removed below
            string p = Path.Combine(dir, item);
            try
            {
                if (Directory.Exists(p)) Directory.Delete(p, true);
                else if (File.Exists(p)) File.Delete(p);
            }
            catch { }
        }

        if (purge)
        {
            report(65, "Deleting your settings and data");
            TryDeleteDir(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), T.AppName));
            TryDeleteDir(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), T.AppName));
        }

        report(85, "Unregistering");
        try { Registry.CurrentUser.DeleteSubKeyTree(T.RegKey, false); } catch { }

        // This program cannot delete itself while it runs: hand that to a hidden command that waits,
        // deletes Uninstall.exe and removes the folder only if it is empty.
        string self = Path.Combine(dir, "Uninstall.exe");
        var psi = new ProcessStartInfo("cmd.exe", "/c ping 127.0.0.1 -n 3 > nul & del /f /q \"" + self + "\" & rmdir \"" + dir + "\"");
        psi.CreateNoWindow = true;
        psi.UseShellExecute = false;
        psi.WindowStyle = ProcessWindowStyle.Hidden;
        Process.Start(psi);
        report(100, "Done");
    }
}
#endif

static class Program
{
    static string Arg(string[] args, string prefix)
    {
        foreach (string a in args) if (a.StartsWith(prefix, StringComparison.OrdinalIgnoreCase)) return a.Substring(prefix.Length).Trim('"');
        return null;
    }
    static bool Flag(string[] args, string name)
    {
        foreach (string a in args) if (string.Equals(a, name, StringComparison.OrdinalIgnoreCase)) return true;
        return false;
    }

    [STAThread]
    static int Main(string[] args)
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        bool silent = Flag(args, "/S");
#if !UNINSTALLER
        string dir;
        try { dir = Sys.NormalizeInstallDir(Arg(args, "/D=") ?? T.DefaultDir()); }
        catch { return 2; }
        if (silent)
        {
            if (Sys.RunningFrom(dir).Count > 0) return 3;
            try { Installer.Install(dir, !Flag(args, "/nodesktop"), !Flag(args, "/nomenu"), delegate(int p, string s) { }); return 0; }
            catch { return 1; }
        }
        Application.Run(new WizardForm(false, dir));
        return 0;
#else
        string dir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
        if (!File.Exists(Path.Combine(dir, "EmberTurtle.exe"))) return 2;
        if (silent)
        {
            if (Sys.RunningFrom(dir).Count > 0) return 3;
            try { Remover.Remove(dir, Flag(args, "/purge"), delegate(int p, string s) { }); return 0; }
            catch { return 1; }
        }
        Application.Run(new WizardForm(true, dir));
        return 0;
#endif
    }
}
