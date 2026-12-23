// Farm2Table Setup: installs (and removes) the Farm2Table game for the current Windows user. No administrator needed.
// Farm2Table is a standalone desktop app (it carries its own copy of the browser engine), so nothing else has to be installed.
// Build it with build-installer.ps1. The files it installs are packed inside this program (the "payload.cab" resource).
//
// Command line (for testing or quiet installs):
//   /silent            no windows, just do it           /D=<folder>      install here instead of %LOCALAPPDATA%\Farm2Table
//   /nodesktop         skip the Desktop shortcut        /noshortcuts     no shortcuts at all
//   /nolaunch          don't start Farm2Table afterwards      /uninstall       remove Farm2Table
//   /regkey=<name>     name of the Apps & features entry (default "Farm2Table")
//   /update            used by the game's updater: a progress window only, keeps your shortcuts, reopens the game
//   /shortcutroot=<f>  put the shortcuts under <f>\Desktop and <f>\Programs instead of the real folders (testing)
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Management;
using System.Reflection;
using System.Text;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Farm2Table Setup")]
[assembly: AssemblyProduct("Farm2Table")]
[assembly: AssemblyCompany("Farm2Table")]
[assembly: AssemblyDescription("Installer for the Farm2Table game")]
[assembly: AssemblyCopyright("Farm2Table")]

public class Opts
{
    public bool Silent, NoDesktop, NoShortcuts, NoLaunch, Uninstall, Update;
    public string Dir, RegKey = "Farm2Table", ShortcutRoot;
    public static Opts Parse(string[] args)
    {
        Opts o = new Opts();
        foreach (string raw in args)
        {
            string a = raw.Trim(), l = a.ToLowerInvariant();
            if (l == "/silent" || l == "/s" || l == "/quiet") o.Silent = true;
            else if (l == "/nodesktop") o.NoDesktop = true;
            else if (l == "/noshortcuts") o.NoShortcuts = true;
            else if (l == "/nolaunch") o.NoLaunch = true;
            else if (l == "/uninstall") o.Uninstall = true;
            else if (l == "/update") o.Update = true;
            else if (l.StartsWith("/d=")) o.Dir = a.Substring(3).Trim('"');
            else if (l.StartsWith("/regkey=")) o.RegKey = a.Substring(8).Trim('"');
            else if (l.StartsWith("/shortcutroot=")) o.ShortcutRoot = a.Substring(14).Trim('"');
        }
        if (string.IsNullOrEmpty(o.Dir)) o.Dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Farm2Table");
        o.Dir = Path.GetFullPath(o.Dir).TrimEnd('\\');
        return o;
    }
}

public static class Core
{
    public const string Name = "Farm2Table";
    public static string UninstallKey(Opts o) { return @"Software\Microsoft\Windows\CurrentVersion\Uninstall\" + o.RegKey; }

    // Closes the game if it is running from this folder, and nothing else.
    public static void StopRunning(string dir)
    {
        string prefix = dir.TrimEnd('\\') + "\\";
        try
        {
            using (ManagementObjectSearcher s = new ManagementObjectSearcher("SELECT ProcessId, ExecutablePath FROM Win32_Process WHERE Name = 'Farm2Table.exe'"))
            foreach (ManagementObject m in s.Get())
            {
                string exe = m["ExecutablePath"] as string;
                if (exe == null || !exe.StartsWith(prefix, StringComparison.OrdinalIgnoreCase)) continue;
                try { Process p = Process.GetProcessById(Convert.ToInt32(m["ProcessId"])); p.Kill(); p.WaitForExit(3000); } catch { }
            }
        }
        catch { }
        System.Threading.Thread.Sleep(500);
    }

    static object Com(object target, string member, BindingFlags f, params object[] args)
    {
        return target.GetType().InvokeMember(member, f, null, target, args);
    }
    public static void MakeLink(string path, string target, string args, string workDir, string icon, string desc)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(path));
        object sh = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
        object lnk = Com(sh, "CreateShortcut", BindingFlags.InvokeMethod, path);
        Com(lnk, "TargetPath", BindingFlags.SetProperty, target);
        Com(lnk, "Arguments", BindingFlags.SetProperty, args);
        Com(lnk, "WorkingDirectory", BindingFlags.SetProperty, workDir);
        Com(lnk, "IconLocation", BindingFlags.SetProperty, icon);
        Com(lnk, "Description", BindingFlags.SetProperty, desc);
        Com(lnk, "Save", BindingFlags.InvokeMethod);
    }
    public static string LinkTarget(string path)
    {
        try
        {
            object sh = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
            object lnk = Com(sh, "CreateShortcut", BindingFlags.InvokeMethod, path);
            return Com(lnk, "TargetPath", BindingFlags.GetProperty) as string;
        }
        catch { return null; }
    }

    public static string DesktopDir(Opts o) { return o.ShortcutRoot != null ? Path.Combine(o.ShortcutRoot, "Desktop") : Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory); }
    public static string MenuDir(Opts o) { return o.ShortcutRoot != null ? Path.Combine(o.ShortcutRoot, "Programs") : Environment.GetFolderPath(Environment.SpecialFolder.Programs); }

    public static void Launch(string dir)
    {
        ProcessStartInfo psi = new ProcessStartInfo(Path.Combine(dir, "Farm2Table.exe"));
        psi.WorkingDirectory = dir; psi.UseShellExecute = false;
        Process.Start(psi);
    }

    static long DirBytes(string d)
    {
        long n = 0;
        try { foreach (string f in Directory.EnumerateFiles(d, "*", SearchOption.AllDirectories)) { try { n += new FileInfo(f).Length; } catch { } } } catch { }
        return n;
    }

    public static void Install(Opts o, bool desktopLink, Action<string, int> progress)
    {
        if (progress == null) progress = delegate { };
        progress("Checking your computer…", 5);
        string dir = o.Dir;
        progress("Closing any running copy of Farm2Table…", 12);
        if (Directory.Exists(dir)) StopRunning(dir);
        progress("Copying files…", 20);
        Directory.CreateDirectory(dir);
        try { string appDir = Path.Combine(dir, @"resources\app"); if (Directory.Exists(appDir)) Directory.Delete(appDir, true); } catch { }   // old app files go; the new ones come from this setup
        Assembly asm = Assembly.GetExecutingAssembly();
        // The files are packed in a Windows cabinet (LZX compression: about a fifth smaller than a zip). Windows' own expand.exe unpacks it.
        string cab = Path.Combine(Path.GetTempPath(), "farm2table-setup-" + Guid.NewGuid().ToString("N") + ".cab");
        try
        {
            using (Stream s = asm.GetManifestResourceStream("payload.cab"))
            {
                if (s == null) throw new Exception("This setup file is damaged (its files are missing). Please download it again.");
                using (FileStream f = File.Create(cab)) s.CopyTo(f);
            }
            long baseline = DirBytes(dir);
            ProcessStartInfo psi = new ProcessStartInfo(Path.Combine(Environment.SystemDirectory, "expand.exe"), "\"" + cab + "\" -F:* \"" + dir.TrimEnd('\\') + "\"");
            psi.UseShellExecute = false; psi.CreateNoWindow = true; psi.RedirectStandardOutput = true; psi.RedirectStandardError = true;
            using (Process p = Process.Start(psi))
            {
                p.OutputDataReceived += delegate { }; p.ErrorDataReceived += delegate { };
                p.BeginOutputReadLine(); p.BeginErrorReadLine();
                while (!p.WaitForExit(400))
                {
                    long done = Math.Max(0, DirBytes(dir) - baseline);
                    progress("Copying files…", 20 + (int)(45 * Math.Min(1.0, done / (double)Ver.TotalBytes)));
                }
                p.WaitForExit();
                if (p.ExitCode != 0) throw new Exception("Setup couldn’t unpack Farm2Table’s files (error " + p.ExitCode + "). Check there is enough free space and try again.");
            }
        }
        finally { try { File.Delete(cab); } catch { } }
        progress("Setting up Farm2Table…", 70);
        string self = asm.Location, mine = Path.Combine(dir, "Farm2TableSetup.exe");
        if (!string.Equals(Path.GetFullPath(self), Path.GetFullPath(mine), StringComparison.OrdinalIgnoreCase)) File.Copy(self, mine, true);
        File.WriteAllText(Path.Combine(dir, "version.txt"), Ver.V);
        string exeFile = Path.Combine(dir, "Farm2Table.exe"), ico = Path.Combine(dir, @"resources\app\game\farm.ico");
        if (!File.Exists(exeFile)) throw new Exception("Setup couldn’t copy Farm2Table’s files. A security program may be blocking it; please try again.");
        if (!o.NoShortcuts)
        {
            progress("Making shortcuts…", 80);
            MakeLink(Path.Combine(MenuDir(o), "Farm2Table.lnk"), exeFile, "", dir, ico, "Farm2Table - farm, fish, cook and serve");
            if (desktopLink && !o.NoDesktop) MakeLink(Path.Combine(DesktopDir(o), "Farm2Table.lnk"), exeFile, "", dir, ico, "Farm2Table - farm, fish, cook and serve");
        }
        progress("Adding Farm2Table to Apps & features…", 90);
        using (RegistryKey k = Registry.CurrentUser.CreateSubKey(UninstallKey(o)))
        {
            k.SetValue("DisplayName", "Farm2Table");
            k.SetValue("DisplayVersion", Ver.V);
            k.SetValue("Publisher", "Farm2Table");
            k.SetValue("InstallLocation", dir);
            k.SetValue("DisplayIcon", ico);
            k.SetValue("UninstallString", "\"" + mine + "\" /uninstall" + (o.RegKey != "Farm2Table" ? " /regkey=" + o.RegKey : "") + (o.ShortcutRoot != null ? " \"/shortcutroot=" + o.ShortcutRoot + "\"" : "") + " \"/D=" + dir + "\"");
            k.SetValue("NoModify", 1, RegistryValueKind.DWord);
            k.SetValue("NoRepair", 1, RegistryValueKind.DWord);
            long size = 0; foreach (string f in Directory.GetFiles(dir, "*", SearchOption.AllDirectories)) size += new FileInfo(f).Length;
            k.SetValue("EstimatedSize", (int)(size / 1024), RegistryValueKind.DWord);
        }
        progress("Done", 100);
    }

    public static void Uninstall(Opts o)
    {
        string dir = o.Dir;
        StopRunning(dir);
        foreach (string folder in new string[] { MenuDir(o), DesktopDir(o) })
        {
            string p = Path.Combine(folder, "Farm2Table.lnk");
            if (!File.Exists(p)) continue;
            string tgt = LinkTarget(p);
            if (tgt != null && tgt.StartsWith(dir + "\\", StringComparison.OrdinalIgnoreCase)) { try { File.Delete(p); } catch { } }   // only our own shortcuts
        }
        try { Registry.CurrentUser.DeleteSubKeyTree(UninstallKey(o), false); } catch { }
        if (Directory.Exists(dir))
        {
            // Farm2Table's own folder only. This program is running from inside it, so a short helper deletes it a moment after we exit.
            ProcessStartInfo psi = new ProcessStartInfo("cmd.exe", "/c ping 127.0.0.1 -n 3 >nul & rd /s /q \"" + dir + "\"");
            psi.CreateNoWindow = true; psi.UseShellExecute = false; psi.WindowStyle = ProcessWindowStyle.Hidden;
            Process.Start(psi);
        }
    }
}

public class SetupForm : Form
{
    static readonly Color Bg = Color.FromArgb(38, 52, 30), Fg = Color.FromArgb(240, 240, 245), Muted = Color.FromArgb(160, 160, 175), Accent = Color.FromArgb(196, 73, 47), Btn2 = Color.FromArgb(62, 80, 50);
    readonly Opts o;
    Label title, sub, body, status; PictureBox logo; CheckBox cbDesk, cbLaunch; Button primary, secondary; ProgressBar bar;
    int stage;   // 0 welcome, 1 working, 2 finished, 3 failed
    BackgroundWorker bw;

    static Button MakeButton(string text, Color back, Rectangle r)
    {
        Button b = new Button(); b.Text = text; b.Bounds = r; b.FlatStyle = FlatStyle.Flat; b.FlatAppearance.BorderSize = 0; b.BackColor = back; b.ForeColor = Color.White;
        b.Font = new Font("Segoe UI", 10f, FontStyle.Bold); b.Cursor = Cursors.Hand; b.UseVisualStyleBackColor = false; return b;
    }
    static Label MakeLabel(string text, Rectangle r, float size, FontStyle st, Color c)
    {
        Label l = new Label(); l.Text = text; l.Bounds = r; l.Font = new Font("Segoe UI", size, st); l.ForeColor = c; l.BackColor = Color.Transparent; return l;
    }
    static CheckBox MakeCheck(string text, Rectangle r, bool on)
    {
        CheckBox c = new CheckBox(); c.Text = text; c.Bounds = r; c.Checked = on; c.ForeColor = Fg; c.BackColor = Color.Transparent; c.Font = new Font("Segoe UI", 10f); c.FlatStyle = FlatStyle.Flat; c.BackColor = Bg; c.FlatAppearance.CheckedBackColor = Bg; c.FlatAppearance.MouseOverBackColor = Bg; c.FlatAppearance.MouseDownBackColor = Bg; c.UseVisualStyleBackColor = false; return c;
    }

    public SetupForm(Opts opts)
    {
        o = opts;
        Text = o.Uninstall ? "Farm2Table Uninstall" : "Farm2Table Setup";
        FormBorderStyle = FormBorderStyle.FixedDialog; MaximizeBox = false; MinimizeBox = true; StartPosition = FormStartPosition.CenterScreen;
        ClientSize = new Size(560, 380); BackColor = Bg; ForeColor = Fg; Font = new Font("Segoe UI", 10f);
        using (Stream s = Assembly.GetExecutingAssembly().GetManifestResourceStream("farm.ico"))
        {
            if (s != null)
            {
                MemoryStream ms = new MemoryStream(); s.CopyTo(ms); byte[] raw = ms.ToArray();
                try { Icon = new Icon(new MemoryStream(raw), 32, 32); } catch { }
                Bitmap bmp = IconBitmap(raw, 64);
                if (bmp != null) { logo = new PictureBox(); logo.Image = bmp; logo.SizeMode = PictureBoxSizeMode.Zoom; logo.Bounds = new Rectangle(32, 28, 64, 64); Controls.Add(logo); }
            }
        }
        title = MakeLabel(o.Uninstall ? "Remove Farm2Table" : "Welcome to Farm2Table", new Rectangle(112, 30, 420, 40), 22f, FontStyle.Bold, Fg);
        sub = MakeLabel(o.Uninstall ? "Farm2Table will be removed from this computer." : "Grow it, catch it, cook it, serve it.", new Rectangle(114, 72, 420, 24), 10.5f, FontStyle.Regular, Muted);
        body = MakeLabel("", new Rectangle(34, 116, 496, 120), 10f, FontStyle.Regular, Fg);
        status = MakeLabel("", new Rectangle(34, 246, 496, 40), 10f, FontStyle.Regular, Muted);
        bar = new ProgressBar(); bar.Bounds = new Rectangle(34, 222, 492, 14); bar.Visible = false; bar.Style = ProgressBarStyle.Continuous;
        cbDesk = MakeCheck("Put a Farm2Table shortcut on my Desktop", new Rectangle(34, 246, 400, 26), true);
        cbLaunch = MakeCheck("Start Farm2Table now", new Rectangle(34, 246, 400, 26), true); cbLaunch.Visible = false;
        primary = MakeButton(o.Uninstall ? "Remove" : "Install", Accent, new Rectangle(350, 318, 176, 40));
        secondary = MakeButton("Cancel", Btn2, new Rectangle(236, 318, 100, 40));
        primary.Click += OnPrimary; secondary.Click += delegate { Close(); };
        Controls.AddRange(new Control[] { title, sub, body, bar, status, cbDesk, cbLaunch, primary, secondary });
        if (o.Uninstall) { cbDesk.Visible = false; body.Text = "Your saved kitchen stays in your user profile on this computer, so if you install Farm2Table again later it comes back."; }
        else body.Text = "Run a farm, fish the pond, butcher and chop your own ingredients, and build a five-star restaurant. It installs just for you (no administrator needed) into:\r\n\r\n" + o.Dir;
        AcceptButton = primary;
        if (o.Update)
        {
            title.Text = "Updating Farm2Table…"; sub.Text = "This takes a minute. The game reopens when it’s done."; body.Text = "";
            cbDesk.Checked = false; cbDesk.Visible = false; primary.Visible = false; secondary.Visible = false;
            Shown += delegate { OnPrimary(this, EventArgs.Empty); };
            FormClosing += delegate (object s2, FormClosingEventArgs a) { if (stage == 1) a.Cancel = true; };   // half a copy would not start
        }
    }

    // Picks the picture closest to the wanted size out of an .ico file. Modern icons keep their pictures as PNG,
    // which the built-in Icon.ToBitmap() can't read, so read the file's table of pictures directly.
    static Bitmap IconBitmap(byte[] ico, int want)
    {
        try
        {
            int n = BitConverter.ToUInt16(ico, 4), bestAt = -1, bestW = 0;
            for (int i = 0; i < n; i++)
            {
                int at = 6 + 16 * i, w = ico[at] == 0 ? 256 : ico[at];
                if (bestAt < 0 || Math.Abs(w - want) < Math.Abs(bestW - want)) { bestAt = at; bestW = w; }
            }
            int size = (int)BitConverter.ToUInt32(ico, bestAt + 8), off = (int)BitConverter.ToUInt32(ico, bestAt + 12);
            byte[] img = new byte[size]; Array.Copy(ico, off, img, 0, size);
            if (img.Length > 8 && img[0] == 0x89 && img[1] == 0x50) return new Bitmap(new MemoryStream(img));
            return new Icon(new MemoryStream(ico), want, want).ToBitmap();
        }
        catch { return null; }
    }

    void OnPrimary(object sender, EventArgs e)
    {
        if (stage == 2 || stage == 3) { if (stage == 2 && cbLaunch.Visible && cbLaunch.Checked && !o.Uninstall) { try { Core.Launch(o.Dir); } catch { } } Close(); return; }
        if (stage != 0) return;
        stage = 1; primary.Enabled = false; secondary.Enabled = false; cbDesk.Visible = false; bar.Visible = true; status.Top = 246;
        title.Text = o.Uninstall ? "Removing Farm2Table…" : o.Update ? "Updating Farm2Table…" : "Installing Farm2Table…"; body.Text = "";
        bool desk = cbDesk.Checked;
        bw = new BackgroundWorker(); bw.WorkerReportsProgress = true;
        bw.DoWork += delegate (object s2, DoWorkEventArgs a)
        {
            if (o.Uninstall) { Core.Uninstall(o); }
            else Core.Install(o, desk, delegate (string msg, int pct) { bw.ReportProgress(pct, msg); });
        };
        bw.ProgressChanged += delegate (object s2, ProgressChangedEventArgs a) { bar.Value = Math.Max(0, Math.Min(100, a.ProgressPercentage)); status.Text = a.UserState as string; };
        bw.RunWorkerCompleted += delegate (object s2, RunWorkerCompletedEventArgs a)
        {
            primary.Enabled = true; bar.Visible = false; status.ForeColor = Muted;
            if (o.Update)
            {
                if (a.Error == null) { stage = 2; if (!o.NoLaunch) { try { Core.Launch(o.Dir); } catch { } } Close(); return; }
                primary.Visible = true;
            }
            if (a.Error != null)
            {
                stage = 3; title.Text = o.Uninstall ? "Couldn’t remove Farm2Table" : "Setup couldn’t finish"; body.Text = a.Error.Message; body.ForeColor = Color.FromArgb(255, 140, 150); status.Text = ""; primary.Text = "Close"; secondary.Visible = false;
            }
            else
            {
                stage = 2; secondary.Visible = false; primary.Text = o.Uninstall ? "Close" : "Finish"; status.Text = "";
                if (o.Uninstall) { title.Text = "Farm2Table was removed"; body.Text = "Thanks for playing. Your save is still on this computer."; }
                else { title.Text = "Farm2Table is ready"; body.Text = "Find Farm2Table in your Start menu" + (desk && !o.NoShortcuts ? " and on your Desktop" : "") + ".\r\n\r\nTo remove it later, use Settings → Apps → Installed apps → Farm2Table."; cbLaunch.Visible = !o.NoLaunch; }
            }
        };
        bw.RunWorkerAsync();
    }

    // For checking how the windows look without clicking through them: saves a picture of the window.
    public static void Preview(string mode, string png)
    {
        Opts o = new Opts(); o.Dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Farm2Table"); o.Uninstall = mode == "uninstall";
        using (SetupForm f = new SetupForm(o))
        {
            if (mode == "done") { f.stage = 2; f.title.Text = "Farm2Table is ready"; f.body.Text = "Find Farm2Table in your Start menu and on your Desktop.\r\n\r\nTo remove it later, use Settings → Apps → Installed apps → Farm2Table."; f.cbDesk.Visible = false; f.cbLaunch.Visible = true; f.primary.Text = "Finish"; f.secondary.Visible = false; }
            if (mode == "working") { f.title.Text = "Installing Farm2Table…"; f.body.Text = ""; f.cbDesk.Visible = false; f.bar.Visible = true; f.bar.Value = 55; f.status.Text = "Copying files…"; f.primary.Enabled = false; f.secondary.Enabled = false; }
            f.CreateControl(); f.Show(); Application.DoEvents();
            using (Bitmap b = new Bitmap(f.Width, f.Height)) { f.DrawToBitmap(b, new Rectangle(0, 0, f.Width, f.Height)); b.Save(png, System.Drawing.Imaging.ImageFormat.Png); }
        }
    }
}

public static class Program
{
    [STAThread]
    public static int Main(string[] args)
    {
        Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
        Opts o = Opts.Parse(args);
        try
        {
            if (o.Silent)
            {
                if (o.Uninstall) Core.Uninstall(o); else Core.Install(o, true, null);
                if (!o.Uninstall && !o.NoLaunch) Core.Launch(o.Dir);
                return 0;
            }
            if (o.Uninstall && !File.Exists(Path.Combine(o.Dir, "Farm2Table.exe")))
            {
                MessageBox.Show("Farm2Table doesn’t seem to be installed in " + o.Dir + ".", "Farm2Table", MessageBoxButtons.OK, MessageBoxIcon.Information); return 0;
            }
            Application.Run(new SetupForm(o));
            return 0;
        }
        catch (Exception e)
        {
            if (!o.Silent) MessageBox.Show(e.Message, "Farm2Table Setup", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }
}
